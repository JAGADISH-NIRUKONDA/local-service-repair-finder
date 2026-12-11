export type DemoRole = 'customer' | 'technician' | 'admin';

export type BookingStatus =
  | 'BOOKED'
  | 'ASSIGNED'
  | 'ON_THE_WAY'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'DECLINED';

export type KycStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface WorkingDayHours {
  enabled: boolean;
  start: string;
  end: string;
  breakStart: string;
  breakEnd: string;
}

export type WorkingDayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type WeeklyWorkingHours = Record<WorkingDayKey, WorkingDayHours>;

export interface ProviderHoliday {
  date: string;
  reason?: string;
}

export interface ProviderServiceArea {
  id: string;
  city: string;
  locality: string;
  postalCode: string;
  isPrimary: boolean;
}

export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export type CategoryIconName =
  | 'Wrench'
  | 'Zap'
  | 'Wind'
  | 'Hammer'
  | 'Refrigerator';

export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  icon: CategoryIconName;
  baseInspectionFee: number;
  standardServiceCharge: number;
  feeWaivedOnRepair: boolean;
  avgEtaMinutes: number;
  sampleProblems: string[];
}

export interface Technician {
  id: string;
  name: string;
  avatarInitials: string;
  accentColor: string;
  phone: string;
  area: string;
  categoryIds: string[];
  specialty: string;
  rating: number;
  completedJobs: number;
  distanceKm: number;
  etaMinutes: number;
  isOnline: boolean;
  kycStatus: KycStatus;
  kycDocumentId: string;
  kycCertificateName: string;
  submittedAt: string;
  weeklyEarnings: number;
  unavailableFrom?: string;
  unavailableUntil?: string;
  unavailabilityReason?: string;
  manualAvailabilityEnabled?: boolean;
  workingHours?: WeeklyWorkingHours;
  holidays?: ProviderHoliday[];
  serviceAreas?: ProviderServiceArea[];
  dailyJobCapacity?: number;
}

export interface PricingBreakdown {
  baseInspectionFee: number;
  inspectionWaived: boolean;
  standardServiceCharge: number;
  sparePartsCost: number;
  sparePartsNote: string;
  platformFee: number;
  totalAmount: number;
}

export interface BookingTimelineEvent {
  status: BookingStatus;
  timestamp: string;
  note: string;
}

export interface BookingRescheduleRequest {
  requestId: string;
  scheduledDate: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  scheduledSlot: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  respondedAt?: string;
}

export interface Booking {
  id: string;
  customerName: string;
  customerPhone: string;
  categoryId: string;
  technicianId: string | null;
  problemSummary: string;
  scheduledSlot: string;
  scheduledDate?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  rescheduleRequest?: BookingRescheduleRequest;
  address: string;
  landmark: string;
  status: BookingStatus;
  safetyOtp: string;
  otpVerified: boolean;
  distanceKm: number;
  pricing: PricingBreakdown;
  timeline: BookingTimelineEvent[];
  createdAt: string;
  updatedAt: string;
  arrivedAt?: string;
  repairStartedAt?: string;
}

export interface DisputeRecord {
  id: string;
  bookingId: string;
  customerName: string;
  technicianName: string;
  reason: string;
  refundAmount: number;
  status: 'OPEN' | 'RESOLVED' | 'REFUNDED';
  createdAt: string;
}

export interface CityMetrics {
  activeBookings: number;
  completedBookings: number;
  verifiedTechnicians: number;
  pendingKycCount: number;
  avgResponseMinutes: number;
  openDisputes: number;
}

export interface DatabaseState {
  users: CustomerAccount[];
  categories: ServiceCategory[];
  technicians: Technician[];
  bookings: Booking[];
  disputes: DisputeRecord[];
  avgResponseMinutes: number;
}

export interface AppSnapshot extends Omit<DatabaseState, 'users'> {
  metrics: CityMetrics;
}
