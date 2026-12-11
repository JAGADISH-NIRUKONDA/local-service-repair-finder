import type { ProviderHoliday } from './types';

export function validateProviderHolidays(value: unknown, today = new Date()): ProviderHoliday[] {
  if (!Array.isArray(value)) {
    throw new Error('Holiday settings are invalid.');
  }

  const seenDates = new Set<string>();
  const todayKey = formatDateKey(today);
  return value.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Each holiday needs a valid date.');
    }
    const holiday = item as Record<string, unknown>;
    if (typeof holiday.date !== 'string' || !isCalendarDate(holiday.date)) {
      throw new Error('Enter a valid holiday date.');
    }
    if (holiday.date < todayKey) {
      throw new Error('Holiday dates must be today or later.');
    }
    if (seenDates.has(holiday.date)) {
      throw new Error(`A holiday is already set for ${holiday.date}.`);
    }
    seenDates.add(holiday.date);

    const reason = typeof holiday.reason === 'string' ? holiday.reason.trim() : '';
    if (reason.length > 200) {
      throw new Error('Holiday reasons must be 200 characters or fewer.');
    }
    return reason ? { date: holiday.date, reason } : { date: holiday.date };
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export function parseProviderHolidays(value: unknown): ProviderHoliday[] | undefined {
  try {
    return validateProviderHolidays(value);
  } catch {
    return undefined;
  }
}

export function isHolidayDate(
  holidays: readonly ProviderHoliday[] | undefined,
  date: string
): boolean {
  return Boolean(holidays?.some((holiday) => holiday.date === date));
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
