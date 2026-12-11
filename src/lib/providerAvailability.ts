import type { Technician } from './types';

export interface AvailabilityUpdate {
  isOnline: boolean;
  unavailableFrom: string | null;
  unavailableUntil: string | null;
  unavailabilityReason: string;
}

export function validateAvailabilityUpdate(
  value: unknown
): AvailabilityUpdate {
  if (!value || typeof value !== 'object') {
    throw new Error('Availability settings are invalid.');
  }
  const input = value as Partial<AvailabilityUpdate>;
  if (typeof input.isOnline !== 'boolean') {
    throw new Error('Choose whether to accept new bookings.');
  }

  if (
    (input.unavailableFrom !== undefined && input.unavailableFrom !== null && typeof input.unavailableFrom !== 'string') ||
    (input.unavailableUntil !== undefined && input.unavailableUntil !== null && typeof input.unavailableUntil !== 'string')
  ) {
    throw new Error('Enter valid start and end dates.');
  }
  const from = input.unavailableFrom?.trim() || null;
  const until = input.unavailableUntil?.trim() || null;
  if (Boolean(from) !== Boolean(until)) {
    throw new Error('Enter both a start and end date for temporary unavailability.');
  }
  if (from && until) {
    const startTime = Date.parse(from);
    const endTime = Date.parse(until);
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
      throw new Error('Enter valid start and end dates.');
    }
    if (startTime >= endTime) {
      throw new Error('The end date must be after the start date.');
    }
  }

  const reason = typeof input.unavailabilityReason === 'string'
    ? input.unavailabilityReason.trim()
    : '';
  if (reason.length > 250) {
    throw new Error('The reason must be 250 characters or fewer.');
  }

  return {
    isOnline: input.isOnline,
    unavailableFrom: from,
    unavailableUntil: until,
    unavailabilityReason: reason,
  };
}

export function isTechnicianAvailable(
  technician: Pick<Technician, 'isOnline' | 'unavailableFrom' | 'unavailableUntil'>,
  now: Date = new Date()
): boolean {
  if (!technician.isOnline) return false;

  const from = technician.unavailableFrom;
  const until = technician.unavailableUntil;
  if (!from && !until) return true;
  if (!from || !until) return false;

  const startTime = Date.parse(from);
  const endTime = Date.parse(until);
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || startTime >= endTime) {
    return false;
  }

  const nowTime = now.getTime();
  return nowTime < startTime || nowTime >= endTime;
}

export function toLocalDateTimeInput(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function toAvailabilityIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : value;
}
