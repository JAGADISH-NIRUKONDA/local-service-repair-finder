import type { Booking } from './types';

export interface ProviderRequestNotification {
  booking: Booking;
  isRead: boolean;
}

export function findUnseenProviderRequests(
  bookings: readonly Booking[],
  providerId: string,
  seenBookingIds: ReadonlySet<string>
): Booking[] {
  return bookings.filter((booking) =>
    booking.technicianId === providerId &&
    booking.status === 'BOOKED' &&
    !seenBookingIds.has(booking.id)
  );
}

export function countUnreadProviderRequests(
  notifications: readonly ProviderRequestNotification[]
): number {
  return notifications.reduce((count, notification) => count + (notification.isRead ? 0 : 1), 0);
}

export function markProviderRequestRead(
  notifications: readonly ProviderRequestNotification[],
  bookingId: string
): ProviderRequestNotification[] {
  return notifications.map((notification) =>
    notification.booking.id === bookingId
      ? { ...notification, isRead: true }
      : notification
  );
}

export function markAllProviderRequestsRead(
  notifications: readonly ProviderRequestNotification[]
): ProviderRequestNotification[] {
  return notifications.map((notification) => ({ ...notification, isRead: true }));
}
