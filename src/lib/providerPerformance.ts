import type { BookingStatus } from './types';

export type PerformancePeriod = 'week' | 'month' | 'year';

export interface ProviderPerformanceMetrics {
  totalJobs: number;
  acceptedJobs: number;
  completedJobs: number;
  completionRate: number | null;
  acceptanceRate: number | null;
}

interface PerformanceBooking {
  id: string;
  technicianId: string | null;
  status: BookingStatus;
  createdAt: string;
  timeline: BookingStatus[];
}

export function getPerformanceDateRange(
  period: PerformancePeriod,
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

  start.setMonth(0, 1);
  return { start, end: new Date(start.getFullYear() + 1, 0, 1) };
}

export function calculateProviderPerformance(
  bookings: readonly unknown[],
  providerId: string,
  period: PerformancePeriod,
  now: Date = new Date()
): ProviderPerformanceMetrics {
  const { start, end } = getPerformanceDateRange(period, now);
  const startTime = start.getTime();
  const endTime = end.getTime();
  const seenIds = new Set<string>();
  const providerBookings: PerformanceBooking[] = [];

  for (const value of bookings) {
    const booking = normalizePerformanceBooking(value);
    if (
      !booking ||
      booking.technicianId !== providerId ||
      seenIds.has(booking.id)
    ) {
      continue;
    }

    const createdTime = Date.parse(booking.createdAt);
    if (
      !Number.isFinite(createdTime) ||
      createdTime < startTime ||
      createdTime >= endTime ||
      createdTime > now.getTime()
    ) {
      continue;
    }

    seenIds.add(booking.id);
    providerBookings.push(booking);
  }

  const totalJobs = providerBookings.length;
  const acceptedJobs = providerBookings.filter((booking) =>
    hasReachedAcceptedStage(booking)
  ).length;
  const completedJobs = providerBookings.filter(
    (booking) => booking.status === 'COMPLETED'
  ).length;

  return {
    totalJobs,
    acceptedJobs,
    completedJobs,
    acceptanceRate:
      totalJobs > 0 ? Math.round((acceptedJobs / totalJobs) * 100) : null,
    completionRate:
      acceptedJobs > 0
        ? Math.round((completedJobs / acceptedJobs) * 100)
        : null,
  };
}

function hasReachedAcceptedStage(booking: PerformanceBooking): boolean {
  return (
    booking.timeline.includes('ASSIGNED') ||
    booking.status === 'ASSIGNED' ||
    booking.status === 'ON_THE_WAY' ||
    booking.status === 'IN_PROGRESS' ||
    booking.status === 'COMPLETED'
  );
}

function normalizePerformanceBooking(value: unknown): PerformanceBooking | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as {
    id?: unknown;
    technicianId?: unknown;
    status?: unknown;
    createdAt?: unknown;
    timeline?: unknown;
  };

  if (
    typeof record.id !== 'string' ||
    (typeof record.technicianId !== 'string' && record.technicianId !== null) ||
    !isBookingStatus(record.status) ||
    typeof record.createdAt !== 'string'
  ) {
    return null;
  }

  const timeline = Array.isArray(record.timeline)
    ? record.timeline.flatMap((event) => {
        if (!event || typeof event !== 'object') return [];
        const status = (event as { status?: unknown }).status;
        return isBookingStatus(status) ? [status] : [];
      })
    : [];

  return {
    id: record.id as string,
    technicianId: record.technicianId as string | null,
    status: record.status as BookingStatus,
    createdAt: record.createdAt,
    timeline,
  };
}

function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    value === 'BOOKED' ||
    value === 'ASSIGNED' ||
    value === 'ON_THE_WAY' ||
    value === 'IN_PROGRESS' ||
    value === 'COMPLETED' ||
    value === 'DECLINED'
  );
}
