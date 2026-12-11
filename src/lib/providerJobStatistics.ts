import type { BookingStatus } from './types';

export type JobStatisticsPeriod = 'today' | 'week' | 'month' | 'year';

export interface JobStatistics {
  total: number;
  new: number;
  pending: number;
  accepted: number;
  rejected: number;
  upcoming: number;
  inProgress: number;
  completed: number;
  cancelled: null;
}

interface StatisticsBooking {
  id: string;
  technicianId: string | null;
  status: BookingStatus;
  createdAt: string;
  timeline: { status: BookingStatus }[];
}

export function getJobDateRange(
  period: JobStatisticsPeriod,
  now: Date = new Date()
): { start: Date; end: Date } {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === 'week') {
    const daysSinceMonday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - daysSinceMonday);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { start, end };
  }

  if (period === 'month') {
    start.setDate(1);
    return {
      start,
      end: new Date(start.getFullYear(), start.getMonth() + 1, 1),
    };
  }

  if (period === 'year') {
    start.setMonth(0, 1);
    return {
      start,
      end: new Date(start.getFullYear() + 1, 0, 1),
    };
  }

  return {
    start,
    end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1),
  };
}

export function calculateProviderJobStatistics(
  bookings: readonly unknown[],
  providerId: string,
  period: JobStatisticsPeriod,
  now: Date = new Date()
): JobStatistics {
  const { start, end } = getJobDateRange(period, now);
  const fromTime = start.getTime();
  const untilTime = end.getTime();
  const recentCutoff = now.getTime() - 24 * 60 * 60 * 1000;
  const seenBookingIds = new Set<string>();
  const providerBookings = bookings.flatMap((value) => {
    const booking = normalizeStatisticsBooking(value);
    if (
      !booking ||
      booking.technicianId !== providerId ||
      seenBookingIds.has(booking.id)
    ) {
      return [];
    }

    const createdAt = Date.parse(booking.createdAt);
    if (
      !Number.isFinite(createdAt) ||
      createdAt < fromTime ||
      createdAt > now.getTime() ||
      createdAt >= untilTime
    ) {
      return [];
    }

    seenBookingIds.add(booking.id);
    return [booking];
  });

  const count = (predicate: (booking: StatisticsBooking) => boolean) =>
    providerBookings.reduce(
      (total, booking) => total + (predicate(booking) ? 1 : 0),
      0
    );

  return {
    total: providerBookings.length,
    new: count(
      (booking) =>
        booking.status === 'BOOKED' && Date.parse(booking.createdAt) >= recentCutoff
    ),
    pending: count(
      (booking) =>
        booking.status === 'BOOKED' && Date.parse(booking.createdAt) < recentCutoff
    ),
    accepted: count((booking) =>
      booking.timeline.some((event) => event.status === 'ASSIGNED')
    ),
    rejected: count((booking) => booking.status === 'DECLINED'),
    upcoming: count(
      (booking) => booking.status === 'ASSIGNED' || booking.status === 'ON_THE_WAY'
    ),
    inProgress: count((booking) => booking.status === 'IN_PROGRESS'),
    completed: count((booking) => booking.status === 'COMPLETED'),
    // The booking model has no cancellation status, so a numeric zero would be misleading.
    cancelled: null,
  };
}

function normalizeStatisticsBooking(value: unknown): StatisticsBooking | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Partial<StatisticsBooking>;
  if (
    typeof record.id !== 'string' ||
    (typeof record.technicianId !== 'string' && record.technicianId !== null) ||
    !isBookingStatus(record.status) ||
    typeof record.createdAt !== 'string'
  ) {
    return null;
  }

  const timeline = Array.isArray(record.timeline)
    ? record.timeline.flatMap((event) =>
        event && isBookingStatus(event.status) ? [{ status: event.status }] : []
      )
    : [];

  return {
    id: record.id,
    technicianId: record.technicianId,
    status: record.status,
    createdAt: record.createdAt,
    timeline,
  };
}

export function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    value === 'BOOKED' ||
    value === 'ASSIGNED' ||
    value === 'ON_THE_WAY' ||
    value === 'IN_PROGRESS' ||
    value === 'COMPLETED' ||
    value === 'DECLINED'
  );
}
