import type { Booking, BookingStatus } from './types';

const ACTIVE_JOB_STATUSES = new Set<BookingStatus>([
  'ASSIGNED',
  'ON_THE_WAY',
  'IN_PROGRESS',
]);

export function getProviderActiveJobs(
  bookings: readonly Booking[],
  providerId: string
): Booking[] {
  return bookings
    .filter((booking) =>
      booking.technicianId === providerId &&
      ACTIVE_JOB_STATUSES.has(booking.status)
    )
    .slice()
    .sort((left, right) => {
      const leftDateTime = (left.scheduledDate ?? '9999-99-99') + 'T' + (left.scheduledStartTime ?? '99:99');
      const rightDateTime = (right.scheduledDate ?? '9999-99-99') + 'T' + (right.scheduledStartTime ?? '99:99');
      return leftDateTime.localeCompare(rightDateTime) || left.id.localeCompare(right.id);
    });
}
