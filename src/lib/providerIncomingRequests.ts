import type { Booking } from './types';

export function getProviderIncomingRequests(
  bookings: readonly Booking[],
  providerId: string
): Booking[] {
  const seenIds = new Set<string>();
  return bookings.filter((booking) => {
    if (
      booking.technicianId !== providerId ||
      booking.status !== 'BOOKED' ||
      seenIds.has(booking.id)
    ) {
      return false;
    }
    seenIds.add(booking.id);
    return true;
  });
}

export function assertCanRespondToIncomingRequest(
  booking: Pick<Booking, 'status' | 'technicianId'>,
  providerId: string | undefined
): asserts providerId is string {
  if (booking.status !== 'BOOKED') {
    throw new Error('This request has already been handled.');
  }
  if (!providerId || booking.technicianId !== providerId) {
    throw new Error('This request is not assigned to this provider.');
  }
}
