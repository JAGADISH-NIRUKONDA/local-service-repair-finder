import type { Technician, WeeklyWorkingHours, WorkingDayHours } from './types';
import { isHolidayDate } from './providerHolidays';
export type { WorkingDayHours, WorkingDayKey, WeeklyWorkingHours } from './types';

export const WORK_DAYS = [
  { key: 'monday', label: 'Monday', jsDay: 1 },
  { key: 'tuesday', label: 'Tuesday', jsDay: 2 },
  { key: 'wednesday', label: 'Wednesday', jsDay: 3 },
  { key: 'thursday', label: 'Thursday', jsDay: 4 },
  { key: 'friday', label: 'Friday', jsDay: 5 },
  { key: 'saturday', label: 'Saturday', jsDay: 6 },
  { key: 'sunday', label: 'Sunday', jsDay: 0 },
] as const;

type WorkingDayKey = (typeof WORK_DAYS)[number]['key'];

const DAY_KEYS = WORK_DAYS.map((day) => day.key);

export function emptyWorkingHours(): WeeklyWorkingHours {
  return Object.fromEntries(
    DAY_KEYS.map((key) => [key, { enabled: false, start: '', end: '', breakStart: '', breakEnd: '' }])
  ) as WeeklyWorkingHours;
}

export function validateWeeklyWorkingHours(value: unknown): WeeklyWorkingHours {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Working hours settings are invalid.');
  }

  const input = value as Record<string, unknown>;
  const output = emptyWorkingHours();
  for (const key of DAY_KEYS) {
    const raw = input[key];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`Working hours for ${key} are missing.`);
    }
    const day = raw as Record<string, unknown>;
    if (typeof day.enabled !== 'boolean') {
      throw new Error(`Choose whether ${key} is a working day.`);
    }
    const fields = ['start', 'end', 'breakStart', 'breakEnd'] as const;
    if (fields.some((field) => typeof day[field] !== 'string')) {
      throw new Error(`Enter valid times for ${key}.`);
    }
    const normalized: WorkingDayHours = {
      enabled: day.enabled,
      start: (day.start as string).trim(),
      end: (day.end as string).trim(),
      breakStart: (day.breakStart as string).trim(),
      breakEnd: (day.breakEnd as string).trim(),
    };

    if (!normalized.enabled) {
      output[key] = normalized;
      continue;
    }

    const start = timeToMinutes(normalized.start);
    const end = timeToMinutes(normalized.end);
    if (start === null || end === null) {
      throw new Error(`Set a start and end time for ${key}.`);
    }
    if (start >= end) {
      throw new Error(`${key} must end after it starts. Overnight hours are not supported.`);
    }

    const hasBreakStart = Boolean(normalized.breakStart);
    const hasBreakEnd = Boolean(normalized.breakEnd);
    if (hasBreakStart !== hasBreakEnd) {
      throw new Error(`Enter both break times for ${key}, or leave both blank.`);
    }
    if (hasBreakStart) {
      const breakStart = timeToMinutes(normalized.breakStart);
      const breakEnd = timeToMinutes(normalized.breakEnd);
      if (
        breakStart === null ||
        breakEnd === null ||
        breakStart >= breakEnd ||
        breakStart < start ||
        breakEnd > end
      ) {
        throw new Error(`${key} break must be a valid interval within working hours.`);
      }
    }
    output[key] = normalized;
  }

  if (!DAY_KEYS.some((key) => output[key].enabled)) {
    throw new Error('Select at least one working day.');
  }

  return output;
}

export function parseWeeklyWorkingHours(value: unknown): WeeklyWorkingHours | undefined {
  try {
    return validateWeeklyWorkingHours(value);
  } catch {
    return undefined;
  }
}

export function isBookingWithinWorkingHours(
  technician: Pick<Technician, 'workingHours' | 'holidays'>,
  date: string,
  startTime: string,
  endTime: string,
  now: Date = new Date()
): boolean {
  if (!isCalendarDate(date)) return false;
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (start === null || end === null || start >= end) return false;

  const requestedAt = new Date(`${date}T${startTime}:00`);
  if (!Number.isFinite(requestedAt.getTime()) || requestedAt.getTime() <= now.getTime()) {
    return false;
  }

  const weekday = new Date(`${date}T00:00:00`).getDay();
  if (isHolidayDate(technician.holidays, date)) return false;
  const dayKey = WORK_DAYS.find((day) => day.jsDay === weekday)?.key;
  const day = dayKey ? technician.workingHours?.[dayKey] : undefined;
  if (!day?.enabled) return false;

  const workStart = timeToMinutes(day.start);
  const workEnd = timeToMinutes(day.end);
  if (workStart === null || workEnd === null || start < workStart || end > workEnd) {
    return false;
  }

  const breakStart = timeToMinutes(day.breakStart);
  const breakEnd = timeToMinutes(day.breakEnd);
  if (breakStart !== null && breakEnd !== null && start < breakEnd && end > breakStart) {
    return false;
  }
  return true;
}

export interface AvailableBookingSlot {
  id: string;
  label: string;
  date: string;
  startTime: string;
  endTime: string;
}

export function getAvailableBookingSlots(
  workingHours: WeeklyWorkingHours | undefined,
  now: Date = new Date(),
  daysAhead = 7,
  holidays?: Technician['holidays']
): AvailableBookingSlot[] {
  if (!workingHours) return [];
  const slots: AvailableBookingSlot[] = [];
  const dayBase = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let offset = 0; offset < daysAhead; offset += 1) {
    const date = new Date(dayBase);
    date.setDate(dayBase.getDate() + offset);
    const dateKey = formatDateKey(date);
    if (isHolidayDate(holidays, dateKey)) continue;
    const workDay = WORK_DAYS.find((day) => day.jsDay === date.getDay());
    const day = workDay ? workingHours[workDay.key] : undefined;
    if (!day?.enabled) continue;

    const startMinutes = timeToMinutes(day.start);
    const endMinutes = timeToMinutes(day.end);
    if (startMinutes === null || endMinutes === null) continue;
    for (let slotStart = startMinutes; slotStart + 120 <= endMinutes; slotStart += 120) {
      const slotStartTime = minutesToTime(slotStart);
      const slotEndTime = minutesToTime(slotStart + 120);
      if (!isBookingWithinWorkingHours({ workingHours }, dateKey, slotStartTime, slotEndTime, now)) continue;
      const dayLabel = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
      const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });
      const startDate = new Date(date);
      startDate.setHours(Math.floor(slotStart / 60), slotStart % 60, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(Math.floor((slotStart + 120) / 60), (slotStart + 120) % 60, 0, 0);
      slots.push({
        id: `${dateKey}-${slotStartTime}`,
        label: `${dayLabel}, ${timeLabel.format(startDate)}–${timeLabel.format(endDate)}`,
        date: dateKey,
        startTime: slotStartTime,
        endTime: slotEndTime,
      });
    }
  }
  return slots;
}

export function timeToMinutes(value: string): number | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
