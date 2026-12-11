import type { BookingStatus } from './types';

export type EarningsPeriod = 'today' | 'week' | 'month' | 'year';

export interface EarningsTotals {
  grossServiceValue: number;
  platformFees: number;
  netEarnings: number;
  completedBookings: number;
}

export interface ProviderEarningsSummary {
  selectedPeriod: EarningsTotals;
  today: EarningsTotals;
  week: EarningsTotals;
  month: EarningsTotals;
  pendingEarnings: null;
  paidEarnings: null;
  availableBalance: null;
}

interface EarningsBooking {
  id: string;
  technicianId: string | null;
  status: BookingStatus;
  updatedAt: string;
  timeline: { status: BookingStatus; timestamp: string }[];
  pricing: {
    standardServiceCharge: number;
    sparePartsCost: number;
    platformFee: number;
  };
}

const EMPTY_TOTALS: EarningsTotals = {
  grossServiceValue: 0,
  platformFees: 0,
  netEarnings: 0,
  completedBookings: 0,
};

const PROVIDER_PARTS_SHARE = 0.1;

export function calculateProviderNetEarning(
  standardServiceCharge: number,
  sparePartsCost: number
): number {
  return standardServiceCharge + Math.round(sparePartsCost * PROVIDER_PARTS_SHARE);
}

export function getEarningsDateRange(
  period: EarningsPeriod,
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
    return { start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1) };
  }

  if (period === 'year') {
    start.setMonth(0, 1);
    return { start, end: new Date(start.getFullYear() + 1, 0, 1) };
  }

  return {
    start,
    end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1),
  };
}

export function calculateProviderEarnings(
  bookings: readonly unknown[],
  providerId: string,
  period: EarningsPeriod,
  now: Date = new Date()
): EarningsTotals {
  const { start, end } = getEarningsDateRange(period, now);
  const startTime = start.getTime();
  const endTime = end.getTime();
  const seenIds = new Set<string>();
  const totals = { ...EMPTY_TOTALS };

  for (const value of bookings) {
    const booking = normalizeEarningsBooking(value);
    if (
      !booking ||
      booking.technicianId !== providerId ||
      booking.status !== 'COMPLETED' ||
      seenIds.has(booking.id)
    ) {
      continue;
    }

    const completedAt = getCompletedAt(booking);
    if (!completedAt) continue;
    const completedTime = completedAt.getTime();
    if (
      completedTime < startTime ||
      completedTime >= endTime ||
      completedTime > now.getTime()
    ) {
      continue;
    }

    seenIds.add(booking.id);

    const grossServiceValue =
      booking.pricing.standardServiceCharge + booking.pricing.sparePartsCost;
    const netEarnings = calculateProviderNetEarning(
      booking.pricing.standardServiceCharge,
      booking.pricing.sparePartsCost
    );

    totals.grossServiceValue += grossServiceValue;
    totals.platformFees += booking.pricing.platformFee;
    totals.netEarnings += netEarnings;
    totals.completedBookings += 1;
  }

  return totals;
}

export function getProviderEarningsSummary(
  bookings: readonly unknown[],
  providerId: string,
  selectedPeriod: EarningsPeriod,
  now: Date = new Date()
): ProviderEarningsSummary {
  return {
    selectedPeriod: calculateProviderEarnings(
      bookings,
      providerId,
      selectedPeriod,
      now
    ),
    today: calculateProviderEarnings(bookings, providerId, 'today', now),
    week: calculateProviderEarnings(bookings, providerId, 'week', now),
    month: calculateProviderEarnings(bookings, providerId, 'month', now),
    // There is no payment state, transaction ledger, or payout balance in this project.
    pendingEarnings: null,
    paidEarnings: null,
    availableBalance: null,
  };
}

function normalizeEarningsBooking(value: unknown): EarningsBooking | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as {
    id?: unknown;
    technicianId?: unknown;
    status?: unknown;
    updatedAt?: unknown;
    timeline?: unknown;
    pricing?: unknown;
  };
  const pricing = record.pricing as Record<string, unknown> | null;
  const isAmount = (amount: unknown): amount is number =>
    typeof amount === 'number' && Number.isFinite(amount) && amount >= 0;

  if (
    typeof record.id !== 'string' ||
    (typeof record.technicianId !== 'string' && record.technicianId !== null) ||
    !isBookingStatus(record.status) ||
    typeof record.updatedAt !== 'string' ||
    !pricing ||
    !isAmount(pricing.standardServiceCharge) ||
    !isAmount(pricing.sparePartsCost) ||
    !isAmount(pricing.platformFee)
  ) {
    return null;
  }

  const timeline = Array.isArray(record.timeline)
    ? record.timeline.flatMap((event) => {
        if (!event || typeof event !== 'object') return [];
        const entry = event as { status?: unknown; timestamp?: unknown };
        return isBookingStatus(entry.status) && typeof entry.timestamp === 'string'
          ? [{ status: entry.status, timestamp: entry.timestamp }]
          : [];
      })
    : [];

  return {
    id: record.id as string,
    technicianId: record.technicianId as string | null,
    status: record.status as BookingStatus,
    updatedAt: record.updatedAt as string,
    timeline,
    pricing: {
      standardServiceCharge: pricing.standardServiceCharge,
      sparePartsCost: pricing.sparePartsCost,
      platformFee: pricing.platformFee,
    },
  };
}

function getCompletedAt(booking: EarningsBooking): Date | null {
  for (let index = booking.timeline.length - 1; index >= 0; index -= 1) {
    const event = booking.timeline[index];
    if (event.status !== 'COMPLETED') continue;
    const timestamp = Date.parse(event.timestamp);
    if (Number.isFinite(timestamp)) return new Date(timestamp);
  }

  const updatedAt = Date.parse(booking.updatedAt);
  return Number.isFinite(updatedAt) ? new Date(updatedAt) : null;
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
