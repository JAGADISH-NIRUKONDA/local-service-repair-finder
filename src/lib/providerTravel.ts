import type { Booking } from './types';

export function assertCanStartProviderTravel(
  booking: Pick<Booking, 'status' | 'technicianId'>,
  providerId: string | undefined
): asserts providerId is string {
  if (booking.status !== 'ASSIGNED') {
    throw new Error('Only accepted bookings can start travelling.');
  }
  if (!providerId || booking.technicianId !== providerId) {
    throw new Error('This booking is not assigned to this provider.');
  }
}
