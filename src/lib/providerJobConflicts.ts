import type { Booking, BookingStatus } from './types';
import { timeToMinutes } from './providerWorkingHours';

// BOOKED requests reserve capacity in the existing booking workflow. Accepted
// and in-progress appointments also reserve a slot; completed and declined
// records do not.
const SCHEDULE_CONFLICT_STATUSES = new Set<BookingStatus>([
  'BOOKED',
  'ASSIGNED',
  'ON_THE_WAY',
  'IN_PROGRESS',
]);

export interface ProviderAppointmentSlot {
  scheduledDate: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
}

export function findProviderJobConflict(
  providerId: string,
  slot: ProviderAppointmentSlot,
  bookings: readonly Booking[],
  excludeBookingId?: string
): Booking | undefined {
  const requestedStart = timeToMinutes(slot.scheduledStartTime);
  const requestedEnd = timeToMinutes(slot.scheduledEndTime);
  if (requestedStart === null || requestedEnd === null) return undefined;

  return bookings.find((candidate) => {
    if (
      candidate.id === excludeBookingId ||
      candidate.technicianId !== providerId ||
      candidate.scheduledDate !== slot.scheduledDate ||
      !SCHEDULE_CONFLICT_STATUSES.has(candidate.status) ||
      !candidate.scheduledStartTime ||
      !candidate.scheduledEndTime
    ) {
      return false;
    }

    const existingStart = timeToMinutes(candidate.scheduledStartTime);
    const existingEnd = timeToMinutes(candidate.scheduledEndTime);
    return existingStart !== null &&
      existingEnd !== null &&
      requestedStart < existingEnd &&
      requestedEnd > existingStart;
  });
}

export function assertNoProviderJobConflict(
  providerId: string,
  slot: ProviderAppointmentSlot,
  bookings: readonly Booking[],
  excludeBookingId?: string
): void {
  const conflict = findProviderJobConflict(providerId, slot, bookings, excludeBookingId);
  if (!conflict) return;

  throw new Error(
    'This appointment conflicts with booking ' + conflict.id +
    ' on ' + conflict.scheduledDate +
    ' from ' + conflict.scheduledStartTime +
    ' to ' + conflict.scheduledEndTime + '.'
  );
}
