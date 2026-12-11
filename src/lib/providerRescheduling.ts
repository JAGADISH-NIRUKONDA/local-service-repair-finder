import type { Booking, BookingRescheduleRequest, BookingStatus, Technician } from './types';
import { isTechnicianAvailable } from './providerAvailability';
import { isDailyJobCapacityReached } from './providerJobCapacity';
import { isBookingWithinWorkingHours, timeToMinutes } from './providerWorkingHours';
import { matchesServiceAreaAddress } from './providerServiceAreas';

// The persisted model calls confirmed customer bookings BOOKED and provider
// acceptances ASSIGNED; keep the workflow aligned with those existing values.
const RESCHEDULABLE_STATUSES = new Set<BookingStatus>(['BOOKED', 'ASSIGNED']);
const CONFLICT_STATUSES = new Set<BookingStatus>(['ASSIGNED', 'ON_THE_WAY', 'IN_PROGRESS']);

export interface ProviderRescheduleSlot {
  scheduledDate: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
}

export function isProviderRescheduleEligible(status: BookingStatus): boolean {
  return RESCHEDULABLE_STATUSES.has(status);
}

export function assertCanRequestProviderReschedule(
  booking: Booking,
  providerId: string | undefined
): asserts providerId is string {
  if (!isProviderRescheduleEligible(booking.status)) {
    throw new Error('Only confirmed or accepted bookings can be rescheduled.');
  }
  if (!providerId || booking.technicianId !== providerId) {
    throw new Error('This booking is not assigned to this provider.');
  }
  if (booking.rescheduleRequest?.status === 'PENDING') {
    throw new Error('A rescheduling request is already awaiting customer approval.');
  }
}

export function validateProviderRescheduleSlot(
  booking: Booking,
  providerId: string | undefined,
  provider: Technician | undefined,
  bookings: readonly Booking[],
  slot: ProviderRescheduleSlot,
  now: Date = new Date()
): asserts provider is Technician {
  if (!isProviderRescheduleEligible(booking.status)) {
    throw new Error('Only confirmed or accepted bookings can be rescheduled.');
  }
  if (!providerId || booking.technicianId !== providerId || !provider || provider.id !== providerId) {
    throw new Error('This booking is not assigned to this provider.');
  }
  if (!isTechnicianAvailable(provider, now)) {
    throw new Error('The provider is currently unavailable to reschedule bookings.');
  }

  const { scheduledDate, scheduledStartTime, scheduledEndTime } = slot;
  const startsAt = new Date(`${scheduledDate}T${scheduledStartTime}:00`);
  if (!Number.isFinite(startsAt.getTime()) || !isTechnicianAvailable(provider, startsAt)) {
    throw new Error('The provider is unavailable during the selected appointment time.');
  }
  if (!isBookingWithinWorkingHours(
    provider,
    scheduledDate,
    scheduledStartTime,
    scheduledEndTime,
    now
  )) {
    throw new Error('The selected appointment time is outside working hours or on a holiday.');
  }
  if (!matchesServiceAreaAddress(provider, booking.address)) {
    throw new Error('The booking address is outside the provider service area.');
  }

  const requestedStart = timeToMinutes(scheduledStartTime);
  const requestedEnd = timeToMinutes(scheduledEndTime);
  const overlapsExistingBooking = bookings.some((candidate) => {
    if (
      candidate.id === booking.id ||
      candidate.technicianId !== provider.id ||
      candidate.scheduledDate !== scheduledDate ||
      !CONFLICT_STATUSES.has(candidate.status) ||
      !candidate.scheduledStartTime ||
      !candidate.scheduledEndTime
    ) return false;

    const existingStart = timeToMinutes(candidate.scheduledStartTime);
    const existingEnd = timeToMinutes(candidate.scheduledEndTime);
    return existingStart !== null && existingEnd !== null &&
      requestedStart !== null && requestedEnd !== null &&
      requestedStart < existingEnd && requestedEnd > existingStart;
  });
  if (overlapsExistingBooking) {
    throw new Error('The selected time conflicts with another active booking.');
  }

  if (provider.dailyJobCapacity !== undefined) {
    const otherBookings = bookings.filter((candidate) => candidate.id !== booking.id);
    if (isDailyJobCapacityReached(
      otherBookings,
      provider.id,
      scheduledDate,
      provider.dailyJobCapacity
    )) {
      throw new Error('The provider has reached daily job capacity for this date.');
    }
  }
}

export function createProviderRescheduleRequest(
  requestId: string,
  slot: ProviderRescheduleSlot,
  requestedAt: string
): BookingRescheduleRequest {
  return {
    requestId,
    ...slot,
    scheduledSlot: formatProviderSlotLabel(slot),
    status: 'PENDING',
    requestedAt,
  };
}

export function resolveProviderRescheduleRequest(
  booking: Booking,
  requestId: string | undefined,
  decision: 'APPROVE' | 'REJECT' | undefined,
  nowIso: string
): Booking {
  const request = booking.rescheduleRequest;
  if (!request || request.status !== 'PENDING' || !requestId || request.requestId !== requestId) {
    throw new Error('This rescheduling request is no longer pending.');
  }
  if (decision !== 'APPROVE' && decision !== 'REJECT') {
    throw new Error('Choose whether to approve or reject the new appointment time.');
  }

  request.status = decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  request.respondedAt = nowIso;
  if (decision === 'APPROVE') {
    booking.scheduledDate = request.scheduledDate;
    booking.scheduledStartTime = request.scheduledStartTime;
    booking.scheduledEndTime = request.scheduledEndTime;
    booking.scheduledSlot = request.scheduledSlot;
  }
  booking.updatedAt = nowIso;
  booking.timeline.push({
    status: booking.status,
    timestamp: nowIso,
    note: decision === 'APPROVE'
      ? `Customer approved the new appointment time: ${request.scheduledSlot}`
      : 'Customer rejected the requested appointment change; the original appointment remains scheduled.',
  });
  return booking;
}

function formatProviderSlotLabel(slot: ProviderRescheduleSlot): string {
  const start = new Date(`${slot.scheduledDate}T${slot.scheduledStartTime}:00`);
  const end = new Date(`${slot.scheduledDate}T${slot.scheduledEndTime}:00`);
  const dayLabel = new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(start);
  const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });
  return `${dayLabel}, ${timeLabel.format(start)}–${timeLabel.format(end)}`;
}
