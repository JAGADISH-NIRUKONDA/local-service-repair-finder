import type { Booking } from './types';

export function assertCanMarkProviderArrival(
  booking: Pick<Booking, 'status' | 'technicianId' | 'arrivedAt'>,
  providerId: string | undefined
): asserts providerId is string {
  if (booking.status !== 'ON_THE_WAY') {
    throw new Error('Only travelling bookings can be marked as arrived.');
  }
  if (booking.arrivedAt) {
    throw new Error('This booking has already been marked as arrived.');
  }
  if (!providerId || booking.technicianId !== providerId) {
    throw new Error('This booking is not assigned to this provider.');
  }
}
