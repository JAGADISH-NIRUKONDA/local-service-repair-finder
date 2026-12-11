import type { Booking, BookingStatus } from './types';

const SCHEDULE_STATUSES = new Set<BookingStatus>([
  'BOOKED',
  'ASSIGNED',
  'ON_THE_WAY',
  'IN_PROGRESS',
  'COMPLETED',
]);

export interface ProviderScheduleDay {
  date: string;
  bookings: Booking[];
}

export type ProviderScheduleView = 'day' | 'week' | 'month';

export function getProviderDailySchedule(
  bookings: readonly Booking[],
  providerId: string,
  date: string
): Booking[] {
  return bookings
    .filter((booking) =>
      booking.technicianId === providerId &&
      booking.scheduledDate === date &&
      SCHEDULE_STATUSES.has(booking.status)
    )
    .slice()
    .sort((left, right) => {
      const leftTime = left.scheduledStartTime || '99:99';
      const rightTime = right.scheduledStartTime || '99:99';
      return leftTime.localeCompare(rightTime) || left.id.localeCompare(right.id);
    });
}

export function getProviderWeeklySchedule(
  bookings: readonly Booking[],
  providerId: string,
  selectedDate: string
): ProviderScheduleDay[] {
  const selected = parseCalendarDate(selectedDate);
  if (!selected) return [];

  const monday = new Date(selected);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + offset);
    const dateKey = toDateKey(date);
    return {
      date: dateKey,
      bookings: getProviderDailySchedule(bookings, providerId, dateKey),
    };
  });
}

export function getProviderMonthlySchedule(
  bookings: readonly Booking[],
  providerId: string,
  selectedDate: string
): ProviderScheduleDay[] {
  const selected = parseCalendarDate(selectedDate);
  if (!selected) return [];

  const year = selected.getFullYear();
  const month = selected.getMonth();
  const dayCount = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: dayCount }, (_, offset) => {
    const date = toDateKey(new Date(year, month, offset + 1));
    return {
      date,
      bookings: getProviderDailySchedule(bookings, providerId, date),
    };
  });
}

export function shiftProviderScheduleDate(
  selectedDate: string,
  view: ProviderScheduleView,
  direction: -1 | 1
): string {
  const date = parseCalendarDate(selectedDate);
  if (!date) return selectedDate;

  if (view === 'month') {
    const selectedDay = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + direction);
    const lastDayOfTargetMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(selectedDay, lastDayOfTargetMonth));
  } else {
    date.setDate(date.getDate() + direction * (view === 'week' ? 7 : 1));
  }

  return toDateKey(date);
}

function parseCalendarDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return toDateKey(date) === value ? date : null;
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
