import type { Technician } from './types';
import { parseWeeklyWorkingHours } from './providerWorkingHours';
import { parseProviderHolidays } from './providerHolidays';
import { parseProviderServiceAreas } from './providerServiceAreas';

const PROFILE_FIELD_COUNT = 10;

export function parseProviderTechnician(value: unknown): Technician | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Partial<Technician>;
  const isNumber = (field: unknown): field is number =>
    typeof field === 'number' && Number.isFinite(field);

  if (
    typeof record.id !== 'string' ||
    typeof record.name !== 'string' ||
    typeof record.isOnline !== 'boolean' ||
    (record.kycStatus !== 'APPROVED' &&
      record.kycStatus !== 'PENDING' &&
      record.kycStatus !== 'REJECTED') ||
    !isNumber(record.rating) ||
    !isNumber(record.completedJobs) ||
    !isNumber(record.distanceKm) ||
    !isNumber(record.etaMinutes) ||
    !isNumber(record.weeklyEarnings) ||
    (record.categoryIds !== undefined &&
      (!Array.isArray(record.categoryIds) ||
        !record.categoryIds.every((id) => typeof id === 'string')))
  ) {
    return null;
  }

  return {
    ...record,
    id: record.id,
    name: record.name,
    isOnline: record.isOnline,
    unavailableFrom: typeof record.unavailableFrom === 'string' ? record.unavailableFrom : undefined,
    unavailableUntil: typeof record.unavailableUntil === 'string' ? record.unavailableUntil : undefined,
    unavailabilityReason: typeof record.unavailabilityReason === 'string' ? record.unavailabilityReason : undefined,
    manualAvailabilityEnabled: typeof record.manualAvailabilityEnabled === 'boolean' ? record.manualAvailabilityEnabled : undefined,
    workingHours: parseWeeklyWorkingHours(record.workingHours),
    holidays: parseProviderHolidays(record.holidays),
    serviceAreas: parseProviderServiceAreas(record.serviceAreas),
    dailyJobCapacity:
      typeof record.dailyJobCapacity === 'number' &&
      Number.isSafeInteger(record.dailyJobCapacity) &&
      record.dailyJobCapacity > 0
        ? record.dailyJobCapacity
        : undefined,
    kycStatus: record.kycStatus,
    avatarInitials:
      typeof record.avatarInitials === 'string' ? record.avatarInitials : '',
    accentColor:
      typeof record.accentColor === 'string' ? record.accentColor : '#2563EB',
    phone: typeof record.phone === 'string' ? record.phone : '',
    area: typeof record.area === 'string' ? record.area : '',
    categoryIds: record.categoryIds ?? [],
    specialty: typeof record.specialty === 'string' ? record.specialty : '',
    kycDocumentId:
      typeof record.kycDocumentId === 'string' ? record.kycDocumentId : '',
    kycCertificateName:
      typeof record.kycCertificateName === 'string'
        ? record.kycCertificateName
        : '',
    submittedAt: typeof record.submittedAt === 'string' ? record.submittedAt : '',
    rating: record.rating,
    completedJobs: record.completedJobs,
    distanceKm: record.distanceKm,
    etaMinutes: record.etaMinutes,
    weeklyEarnings: record.weeklyEarnings,
  };
}

export function getProviderProfileCompletion(
  technician: Technician,
  primaryCategoryName?: string
): number {
  const availableProfileFields = [
    Boolean(technician.name.trim()),
    Boolean(technician.avatarInitials.trim() || technician.name.trim()),
    Boolean(technician.id.trim()),
    false, // Email is not part of the technician profile model.
    Boolean(technician.phone.trim()),
    Boolean(technician.specialty.trim()),
    Boolean(primaryCategoryName?.trim()),
    false, // Years of experience is not stored.
    false, // submittedAt is KYC submission time, not account registration.
    Boolean(technician.kycStatus),
  ];

  return Math.round(
    (availableProfileFields.filter(Boolean).length / PROFILE_FIELD_COUNT) * 100
  );
}

export function getProviderInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
