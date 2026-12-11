import type { BookingStatus } from './types';

const CAPACITY_STATUSES: BookingStatus[] = [
  'BOOKED',
  'ASSIGNED',
  'ON_THE_WAY',
  'IN_PROGRESS',
  'COMPLETED',
];

export function validateDailyJobCapacity(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) {
    throw new Error('Daily job capacity must be a positive whole number.');
  }
  return value as number;
}

export function countDailyProviderJobs(
  bookings: readonly unknown[],
  providerId: string,
  date: string
): number {
  const seen = new Set<string>();
  let count = 0;
  for (const value of bookings) {
    if (!value || typeof value !== 'object') continue;
    const booking = value as {
      id?: unknown;
      technicianId?: unknown;
      scheduledDate?: unknown;
      status?: unknown;
    };
    if (
      typeof booking.id !== 'string' ||
      booking.technicianId !== providerId ||
      booking.scheduledDate !== date ||
      !CAPACITY_STATUSES.includes(booking.status as BookingStatus) ||
      seen.has(booking.id)
    ) {
      continue;
    }
    seen.add(booking.id);
    count += 1;
  }
  return count;
}

export function isDailyJobCapacityReached(
  bookings: readonly unknown[],
  providerId: string,
  date: string,
  capacity: number
): boolean {
  return countDailyProviderJobs(bookings, providerId, date) >= capacity;
}

export function getCapacityDates(now = new Date(), days = 7): { date: string; label: string }[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Array.from({ length: days }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const dayLabel = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : new Intl.DateTimeFormat('en', { weekday: 'long' }).format(date);
    const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(date);
    return { date: dateKey, label: `${dayLabel} · ${shortDate}` };
  });
}
