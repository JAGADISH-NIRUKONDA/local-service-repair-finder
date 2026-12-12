import type { Booking, BookingStatus } from './types';

export interface ProviderAppointmentDetails {
  bookingId: string;
  customerName: string;
  serviceName: string;
  problemSummary: string;
  scheduledDate?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  scheduledLabel: string;
  address: string;
  landmark?: string;
  price: number;
  status: BookingStatus;
}

export function getProviderAppointmentDetails(
  booking: Booking,
  serviceName?: string
): ProviderAppointmentDetails {
  return {
    bookingId: booking.id,
    customerName: booking.customerName,
    serviceName: serviceName?.trim() || 'Service',
    problemSummary: booking.problemSummary,
    scheduledDate: booking.scheduledDate,
    scheduledStartTime: booking.scheduledStartTime,
    scheduledEndTime: booking.scheduledEndTime,
    scheduledLabel: booking.scheduledSlot,
    address: booking.address,
    landmark: booking.landmark,
    price: booking.pricing.totalAmount,
    status: booking.status,
  };
}
