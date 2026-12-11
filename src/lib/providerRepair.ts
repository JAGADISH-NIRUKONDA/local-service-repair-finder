import type { Booking } from './types';

export function assertCanStartProviderRepair(
  booking: Pick<Booking, 'status' | 'technicianId' | 'arrivedAt' | 'otpVerified' | 'safetyOtp'>,
  providerId: string | undefined,
  submittedOtp: string
): asserts providerId is string {
  if (booking.status !== 'ON_THE_WAY') {
    throw new Error('Only travelling bookings can start repair.');
  }
  if (!booking.arrivedAt) {
    throw new Error('Mark your arrival before starting repair.');
  }
  if (booking.otpVerified) {
    throw new Error('Repair has already been started.');
  }
  if (!providerId || booking.technicianId !== providerId) {
    throw new Error('This booking is not assigned to this provider.');
  }
  if (submittedOtp !== booking.safetyOtp) {
    throw new Error('Invalid 4-digit Safety OTP. Please check with customer.');
  }
}
