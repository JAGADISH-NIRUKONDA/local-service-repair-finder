import type { Booking, Technician } from './types';
import { isTechnicianAvailable } from './providerAvailability';
import { isDailyJobCapacityReached } from './providerJobCapacity';
import { assertCanRespondToIncomingRequest } from './providerIncomingRequests';
import { matchesServiceAreaAddress } from './providerServiceAreas';
import { isBookingWithinWorkingHours, timeToMinutes } from './providerWorkingHours';

/**
 * Revalidates the rules used when a booking is created immediately before a
 * provider accepts it. The caller must run this and update the booking in the
 * same synchronous store operation to avoid duplicate acceptance races.
 */
export function validateProviderBookingAcceptance(
  booking: Booking,
  providerId: string | undefined,
  provider: Technician | undefined,
  bookings: readonly Booking[],
  now: Date = new Date()
): asserts provider is Technician {
  assertCanRespondToIncomingRequest(booking, providerId);
  if (!provider || provider.id !== providerId) {
    throw new Error('Provider not found.');
  }

  if (!isTechnicianAvailable(provider, now)) {
    throw new Error('You are currently unavailable to accept bookings.');
  }

  const { scheduledDate, scheduledStartTime, scheduledEndTime } = booking;
  if (!scheduledDate || !scheduledStartTime || !scheduledEndTime) {
    throw new Error('This request is missing its scheduled date or time and cannot be accepted.');
  }

  const scheduledStart = new Date(`${scheduledDate}T${scheduledStartTime}:00`);
  if (
    !Number.isFinite(scheduledStart.getTime()) ||
    !isTechnicianAvailable(provider, scheduledStart)
  ) {
    throw new Error('You are unavailable during this booking time.');
  }

  if (!isBookingWithinWorkingHours(
    provider,
    scheduledDate,
    scheduledStartTime,
    scheduledEndTime,
    now
  )) {
    throw new Error('This booking falls outside your working hours or on a holiday.');
  }

  if (!matchesServiceAreaAddress(provider, booking.address)) {
    throw new Error('This booking address is outside your configured service area.');
  }

  const requestedStart = timeToMinutes(scheduledStartTime);
  const requestedEnd = timeToMinutes(scheduledEndTime);
  const hasScheduleConflict = bookings.some((candidate) => {
    if (
      candidate.id === booking.id ||
      candidate.technicianId !== provider.id ||
      candidate.scheduledDate !== scheduledDate ||
      !['ASSIGNED', 'ON_THE_WAY', 'IN_PROGRESS'].includes(candidate.status) ||
      !candidate.scheduledStartTime ||
      !candidate.scheduledEndTime
    ) {
      return false;
    }

    const existingStart = timeToMinutes(candidate.scheduledStartTime);
    const existingEnd = timeToMinutes(candidate.scheduledEndTime);
    return existingStart !== null && existingEnd !== null &&
      requestedStart !== null && requestedEnd !== null &&
      requestedStart < existingEnd && requestedEnd > existingStart;
  });
  if (hasScheduleConflict) {
    throw new Error('You already have another active booking during this time.');
  }

  if (provider.dailyJobCapacity !== undefined) {
    // BOOKED requests already reserve a slot. Exclude this booking while
    // checking for other reservations so it does not count against itself.
    const otherBookings = bookings.filter((candidate) => candidate.id !== booking.id);
    if (isDailyJobCapacityReached(
      otherBookings,
      provider.id,
      scheduledDate,
      provider.dailyJobCapacity
    )) {
      throw new Error('You have reached your job capacity for this day.');
    }
  }
}
