import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import {
  AppSnapshot,
  Booking,
  BookingStatus,
  DatabaseState,
  KycStatus,
  ProviderHoliday,
  ProviderServiceArea,
} from './types';
import { createSeedData } from './seed';
import { generateSafetyOtp } from './utils';
import { hashPassword } from './auth';
import { CustomerAccount } from './types';
import { calculateProviderNetEarning } from './providerEarnings';
import { isTechnicianAvailable, type AvailabilityUpdate } from './providerAvailability';
import { isBookingWithinWorkingHours, type WeeklyWorkingHours } from './providerWorkingHours';
import { matchesServiceAreaAddress } from './providerServiceAreas';
import { isDailyJobCapacityReached, validateDailyJobCapacity } from './providerJobCapacity';
import { assertCanRespondToIncomingRequest } from './providerIncomingRequests';
import { validateProviderBookingAcceptance } from './providerBookingAcceptance';
import { assertNoProviderJobConflict } from './providerJobConflicts';
import { assertCanStartProviderTravel } from './providerTravel';
import { assertCanMarkProviderArrival } from './providerArrival';
import { assertCanStartProviderRepair } from './providerRepair';
import { validateProviderRepairProgress } from './providerRepairProgress';
import {
  assertCanRequestProviderReschedule,
  createProviderRescheduleRequest,
  resolveProviderRescheduleRequest,
  validateProviderRescheduleSlot,
} from './providerRescheduling';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

type GlobalStore = {
  db: DatabaseState | null;
  emitter: EventEmitter;
};

const globalForStore = globalThis as unknown as {
  __serviceFinderStore?: GlobalStore;
};

function getGlobalStore(): GlobalStore {
  if (!globalForStore.__serviceFinderStore) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(100);
    globalForStore.__serviceFinderStore = {
      db: null,
      emitter,
    };
  }
  return globalForStore.__serviceFinderStore;
}

function persistDb(db: DatabaseState, throwOnError = false): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tempPath, DB_PATH);
  } catch (err) {
    console.error('Failed to persist db.json:', err);
    if (throwOnError) {
      throw new Error('Could not save the account. Please try again.');
    }
  }
}

function loadDb(): DatabaseState {
  const store = getGlobalStore();
  if (store.db) {
    return store.db;
  }

  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed?.categories?.length && parsed?.technicians?.length) {
        parsed.users = Array.isArray(parsed.users) ? parsed.users : [];
        store.db = parsed;
        return store.db;
      }
    }
  } catch (err) {
    console.warn('Could not read db.json, regenerating seed data:', err);
  }

  const seeded = createSeedData();
  store.db = seeded;
  persistDb(seeded);
  return seeded;
}

function emitUpdate(reason: string): void {
  const store = getGlobalStore();
  store.emitter.emit('update', {
    reason,
    timestamp: new Date().toISOString(),
  });
}

export function subscribeUpdates(
  listener: (payload: { reason: string; timestamp: string }) => void
): () => void {
  const { emitter } = getGlobalStore();
  emitter.on('update', listener);
  return () => {
    emitter.off('update', listener);
  };
}

export function getSnapshot(): AppSnapshot {
  const db = loadDb();
  const { users: _users, ...snapshotData } = db;
  const activeBookings = db.bookings.filter(
    (b) => b.status !== 'COMPLETED' && b.status !== 'DECLINED'
  ).length;
  const completedBookings = db.bookings.filter(
    (b) => b.status === 'COMPLETED'
  ).length;
  const verifiedTechnicians = db.technicians.filter(
    (t) => t.kycStatus === 'APPROVED'
  ).length;
  const pendingKycCount = db.technicians.filter(
    (t) => t.kycStatus === 'PENDING'
  ).length;
  const openDisputes = db.disputes.filter((d) => d.status === 'OPEN').length;

  return {
    ...snapshotData,
    technicians: db.technicians.map((technician) => ({
      ...technician,
      isOnline: isTechnicianAvailable(technician),
      manualAvailabilityEnabled: technician.isOnline,
    })),
    metrics: {
      activeBookings,
      completedBookings,
      verifiedTechnicians,
      pendingKycCount,
      avgResponseMinutes: db.avgResponseMinutes,
      openDisputes,
    },
  };
}

export class EmailAlreadyRegisteredError extends Error {}

export async function registerCustomerAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const db = loadDb();
  const email = input.email.trim().toLowerCase();

  if (db.users.some((user) => user.email === email)) {
    throw new EmailAlreadyRegisteredError('An account with this email already exists.');
  }

  const passwordHash = await hashPassword(input.password);

  // Check again after hashing so concurrent requests in this process cannot
  // create duplicate email accounts.
  if (db.users.some((user) => user.email === email)) {
    throw new EmailAlreadyRegisteredError('An account with this email already exists.');
  }

  const account: CustomerAccount = {
    id: randomUUID(),
    name: input.name.trim(),
    email,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  const updatedDb = { ...db, users: [...db.users, account] };

  persistDb(updatedDb, true);
  db.users = updatedDb.users;
}

export function getBookingById(id: string): Booking | undefined {
  const db = loadDb();
  return db.bookings.find((b) => b.id === id);
}

export interface CreateBookingInput {
  customerName?: string;
  customerPhone?: string;
  categoryId: string;
  technicianId: string;
  problemSummary: string;
  scheduledSlot: string;
  scheduledDate: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  address: string;
  landmark?: string;
}

export function createBooking(input: CreateBookingInput): Booking {
  const db = loadDb();
  const category = db.categories.find((c) => c.id === input.categoryId);
  if (!category) {
    throw new Error('Selected service category not found');
  }

  const technician = db.technicians.find((t) => t.id === input.technicianId);
  if (!technician) {
    throw new Error('Selected technician not found');
  }
  if (!isTechnicianAvailable(technician)) {
    throw new Error('This provider is currently unavailable for new bookings. Please choose another provider.');
  }
  if (!isBookingWithinWorkingHours(
    technician,
    input.scheduledDate,
    input.scheduledStartTime,
    input.scheduledEndTime
  )) {
    throw new Error('The selected time is outside this provider’s working hours. Please choose another slot.');
  }
  if (!matchesServiceAreaAddress(technician, input.address)) {
    throw new Error('This address is outside the provider’s configured service areas. Please choose another provider.');
  }
  assertNoProviderJobConflict(
    technician.id,
    {
      scheduledDate: input.scheduledDate,
      scheduledStartTime: input.scheduledStartTime,
      scheduledEndTime: input.scheduledEndTime,
    },
    db.bookings
  );
  if (technician.dailyJobCapacity !== undefined) {
    // This synchronous capacity check and insertion run in one event-loop turn.
    if (isDailyJobCapacityReached(
      db.bookings,
      technician.id,
      input.scheduledDate,
      technician.dailyJobCapacity
    )) {
      throw new Error('This provider has reached their job capacity for the selected day. Please choose another time or provider.');
    }
  }

  const maxNum = db.bookings.reduce((max, b) => {
    const parsed = Number(b.id.replace('BK-', ''));
    return Number.isFinite(parsed) && parsed > max ? parsed : max;
  }, 2041);

  const nowIso = new Date().toISOString();
  const baseFee = category.baseInspectionFee;
  const platformFee = 29;

  const newBooking: Booking = {
    id: `BK-${maxNum + 1}`,
    customerName: input.customerName?.trim() || 'Aarav Kulkarni',
    customerPhone: input.customerPhone?.trim() || '+91 98455 61209',
    categoryId: category.id,
    technicianId: technician.id,
    problemSummary: input.problemSummary.trim() || `${category.name} inspection & repair`,
    scheduledSlot: input.scheduledSlot,
    scheduledDate: input.scheduledDate,
    scheduledStartTime: input.scheduledStartTime,
    scheduledEndTime: input.scheduledEndTime,
    address: input.address.trim(),
    landmark: input.landmark?.trim() || 'Main Gate Security',
    status: 'BOOKED',
    safetyOtp: generateSafetyOtp(),
    otpVerified: false,
    distanceKm: technician.distanceKm,
    pricing: {
      baseInspectionFee: baseFee,
      inspectionWaived: false,
      standardServiceCharge: category.standardServiceCharge,
      sparePartsCost: 0,
      sparePartsNote: '',
      platformFee,
      totalAmount: baseFee + platformFee,
    },
    timeline: [
      {
        status: 'BOOKED',
        timestamp: nowIso,
        note: `Booking confirmed with upfront ₹${baseFee} inspection fee (waived if repaired)`,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.bookings = [newBooking, ...db.bookings];
  persistDb(db);
  emitUpdate('booking:created');
  return newBooking;
}

export interface UpdateBookingInput {
  action:
    | 'ACCEPT'
    | 'DECLINE'
    | 'ON_THE_WAY'
    | 'ARRIVE'
    | 'VERIFY_OTP'
    | 'UPDATE_PROGRESS'
    | 'COMPLETE'
    | 'UPDATE_PARTS'
    | 'REQUEST_RESCHEDULE'
    | 'RESPOND_RESCHEDULE';
  otp?: string;
  progressNote?: string;
  sparePartsCost?: number;
  sparePartsNote?: string;
  technicianId?: string;
  declineReason?: string;
  rescheduleDate?: string;
  rescheduleStartTime?: string;
  rescheduleEndTime?: string;
  rescheduleRequestId?: string;
  rescheduleDecision?: 'APPROVE' | 'REJECT';
}

export function updateBooking(
  bookingId: string,
  input: UpdateBookingInput
): Booking {
  const db = loadDb();
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    throw new Error('Booking not found');
  }

  const category = db.categories.find((c) => c.id === booking.categoryId);
  const nowIso = new Date().toISOString();

  const appendTimeline = (status: BookingStatus, note: string) => {
    booking.status = status;
    booking.updatedAt = nowIso;
    booking.timeline.push({ status, timestamp: nowIso, note });
  };

  switch (input.action) {
    case 'ACCEPT': {
      const tech = db.technicians.find((t) => t.id === input.technicianId);
      validateProviderBookingAcceptance(
        booking,
        input.technicianId,
        tech,
        db.bookings,
        new Date(nowIso)
      );
      appendTimeline(
        'ASSIGNED',
        `${tech.name} accepted the job for ${booking.scheduledSlot}`
      );
      break;
    }

    case 'DECLINE': {
      assertCanRespondToIncomingRequest(booking, input.technicianId);
      const tech = db.technicians.find((t) => t.id === input.technicianId);
      if (!tech) throw new Error('Provider not found.');
      if (input.declineReason !== undefined && typeof input.declineReason !== 'string') {
        throw new Error('Decline reason must be text.');
      }
      const reason = input.declineReason?.trim() ?? '';
      if (reason.length > 250) {
        throw new Error('Decline reason must be 250 characters or fewer.');
      }
      appendTimeline(
        'DECLINED',
        reason
          ? `${tech.name} declined: ${reason}`
          : `${tech.name} declined due to schedule conflict`
      );
      break;
    }

    case 'REQUEST_RESCHEDULE': {
      assertCanRequestProviderReschedule(booking, input.technicianId);
      const provider = db.technicians.find((item) => item.id === input.technicianId);
      const scheduledDate = input.rescheduleDate;
      const scheduledStartTime = input.rescheduleStartTime;
      const scheduledEndTime = input.rescheduleEndTime;
      if (
        typeof scheduledDate !== 'string' ||
        typeof scheduledStartTime !== 'string' ||
        typeof scheduledEndTime !== 'string'
      ) {
        throw new Error('Choose a valid appointment date and time.');
      }
      const slot = { scheduledDate, scheduledStartTime, scheduledEndTime };
      if (
        booking.scheduledDate === slot.scheduledDate &&
        booking.scheduledStartTime === slot.scheduledStartTime &&
        booking.scheduledEndTime === slot.scheduledEndTime
      ) {
        throw new Error('Choose a different appointment time.');
      }
      validateProviderRescheduleSlot(
        booking,
        input.technicianId,
        provider,
        db.bookings,
        slot,
        new Date(nowIso)
      );
      booking.rescheduleRequest = createProviderRescheduleRequest(
        randomUUID(),
        slot,
        nowIso
      );
      booking.updatedAt = nowIso;
      booking.timeline.push({
        status: booking.status,
        timestamp: nowIso,
        note: 'Provider requested a new appointment time: ' +
          booking.rescheduleRequest.scheduledSlot +
          '. Awaiting customer approval.',
      });
      break;
    }

    case 'RESPOND_RESCHEDULE': {
      const request = booking.rescheduleRequest;
      if (!request || request.status !== 'PENDING') {
        throw new Error('This rescheduling request is no longer pending.');
      }
      if (!input.rescheduleRequestId || request.requestId !== input.rescheduleRequestId) {
        throw new Error('This rescheduling request is no longer pending.');
      }
      if (input.rescheduleDecision !== 'APPROVE' && input.rescheduleDecision !== 'REJECT') {
        throw new Error('Choose whether to approve or reject the new appointment time.');
      }
      if (input.rescheduleDecision === 'APPROVE') {
        const provider = db.technicians.find((item) => item.id === booking.technicianId);
        validateProviderRescheduleSlot(
          booking,
          booking.technicianId ?? undefined,
          provider,
          db.bookings,
          request,
          new Date(nowIso)
        );
      }
      resolveProviderRescheduleRequest(
        booking,
        input.rescheduleRequestId,
        input.rescheduleDecision,
        nowIso
      );
      break;
    }

    case 'ON_THE_WAY': {
      assertCanStartProviderTravel(booking, input.technicianId);
      appendTimeline(
        'ON_THE_WAY',
        'Technician started travelling to the customer.'
      );
      break;
    }

    case 'ARRIVE': {
      assertCanMarkProviderArrival(booking, input.technicianId);
      booking.arrivedAt = nowIso;
      booking.updatedAt = nowIso;
      booking.timeline.push({
        status: booking.status,
        timestamp: nowIso,
        note: 'Technician arrived at the customer location.',
      });
      break;
    }

    case 'VERIFY_OTP': {
      const submittedOtp = (input.otp ?? '').trim();
      assertCanStartProviderRepair(booking, input.technicianId, submittedOtp);
      booking.otpVerified = true;
      booking.repairStartedAt = nowIso;
      // Once repair starts, inspection fee is waived in favor of service charge
      const waived = category?.feeWaivedOnRepair ?? true;
      booking.pricing.inspectionWaived = waived;
      booking.pricing.totalAmount =
        (waived ? 0 : booking.pricing.baseInspectionFee) +
        booking.pricing.standardServiceCharge +
        booking.pricing.sparePartsCost +
        booking.pricing.platformFee;

      appendTimeline(
        'IN_PROGRESS',
        '4-digit Safety Start OTP verified • Repair in progress (Inspection fee waived)'
      );
      break;
    }

    case 'UPDATE_PARTS': {
      const parts = Math.max(0, Math.round(Number(input.sparePartsCost) || 0));
      booking.pricing.sparePartsCost = parts;
      booking.pricing.sparePartsNote = input.sparePartsNote?.trim() || '';
      booking.pricing.totalAmount =
        (booking.pricing.inspectionWaived ? 0 : booking.pricing.baseInspectionFee) +
        (booking.otpVerified ? booking.pricing.standardServiceCharge : 0) +
        parts +
        booking.pricing.platformFee;
      booking.updatedAt = nowIso;
      break;
    }

    case 'UPDATE_PROGRESS': {
      const note = validateProviderRepairProgress(
        booking,
        input.technicianId,
        input.progressNote ?? ''
      );
      booking.updatedAt = nowIso;
      booking.timeline.push({ status: 'IN_PROGRESS', timestamp: nowIso, note });
      break;
    }

    case 'COMPLETE': {
      if (!booking.otpVerified) {
        throw new Error('Verify the 4-digit Safety Start OTP before completing.');
      }
      const parts =
        input.sparePartsCost !== undefined
          ? Math.max(0, Math.round(Number(input.sparePartsCost) || 0))
          : booking.pricing.sparePartsCost;
      const note =
        input.sparePartsNote !== undefined
          ? input.sparePartsNote.trim()
          : booking.pricing.sparePartsNote;

      const waived = category?.feeWaivedOnRepair ?? true;
      booking.pricing.inspectionWaived = waived;
      booking.pricing.sparePartsCost = parts;
      booking.pricing.sparePartsNote = note;
      booking.pricing.totalAmount =
        (waived ? 0 : booking.pricing.baseInspectionFee) +
        booking.pricing.standardServiceCharge +
        parts +
        booking.pricing.platformFee;

      appendTimeline(
        'COMPLETED',
        `Job completed • Final itemized bill ₹${booking.pricing.totalAmount}`
      );

      if (booking.technicianId) {
        const tech = db.technicians.find((t) => t.id === booking.technicianId);
        if (tech) {
          tech.completedJobs += 1;
          tech.weeklyEarnings += calculateProviderNetEarning(
            booking.pricing.standardServiceCharge,
            parts
          );
        }
      }
      break;
    }
  }

  persistDb(db);
  emitUpdate(`booking:${input.action.toLowerCase()}`);
  return booking;
}

export function updateTechnician(
  technicianId: string,
  updates: {
    isOnline?: boolean;
    kycStatus?: KycStatus;
    availability?: AvailabilityUpdate;
    workingHours?: WeeklyWorkingHours;
    holidays?: ProviderHoliday[];
    serviceAreas?: ProviderServiceArea[];
    dailyJobCapacity?: number;
  }
) {
  const db = loadDb();
  const tech = db.technicians.find((t) => t.id === technicianId);
  if (!tech) {
    throw new Error('Technician not found');
  }

  if (typeof updates.isOnline === 'boolean') {
    tech.isOnline = updates.isOnline;
  }
  if (updates.availability) {
    tech.isOnline = updates.availability.isOnline;
    tech.unavailableFrom = updates.availability.unavailableFrom ?? undefined;
    tech.unavailableUntil = updates.availability.unavailableUntil ?? undefined;
    tech.unavailabilityReason = updates.availability.unavailabilityReason || undefined;
  }
  if (updates.workingHours) {
    tech.workingHours = updates.workingHours;
  }
  if (updates.holidays) {
    tech.holidays = updates.holidays;
  }
  if (updates.serviceAreas) {
    tech.serviceAreas = updates.serviceAreas;
  }
  if (updates.dailyJobCapacity !== undefined) {
    tech.dailyJobCapacity = validateDailyJobCapacity(updates.dailyJobCapacity);
  }
  if (updates.kycStatus) {
    tech.kycStatus = updates.kycStatus;
  }

  persistDb(db);
  emitUpdate('technician:updated');
  return tech;
}

export function updateCategoryRate(
  categoryId: string,
  baseInspectionFee: number,
  standardServiceCharge?: number
) {
  const db = loadDb();
  const category = db.categories.find((c) => c.id === categoryId);
  if (!category) {
    throw new Error('Category not found');
  }

  const sanitizedFee = Math.max(49, Math.round(baseInspectionFee));
  category.baseInspectionFee = sanitizedFee;

  if (standardServiceCharge !== undefined && Number.isFinite(standardServiceCharge)) {
    category.standardServiceCharge = Math.max(99, Math.round(standardServiceCharge));
  }

  persistDb(db);
  emitUpdate('category:updated');
  return category;
}

export function resolveDispute(
  disputeId: string,
  status: 'RESOLVED' | 'REFUNDED'
) {
  const db = loadDb();
  const dispute = db.disputes.find((d) => d.id === disputeId);
  if (!dispute) {
    throw new Error('Dispute not found');
  }
  dispute.status = status;
  persistDb(db);
  emitUpdate('dispute:updated');
  return dispute;
}
