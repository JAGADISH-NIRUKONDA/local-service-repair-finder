import type { Booking, BookingStatus } from './types';

const SCHEDULE_STATUSES = new Set<BookingStatus>([
  'BOOKED',
  'ASSIGNED',
  'ON_THE_WAY',
  'IN_PROGRESS',
  'COMPLETED',
]);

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
