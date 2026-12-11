import type { Booking } from './types';

export function validateProviderRepairProgress(
  booking: Pick<Booking, 'status' | 'technicianId' | 'timeline'>,
  providerId: string | undefined,
  progress: string
): string {
  if (booking.status !== 'IN_PROGRESS') {
    throw new Error('Repair progress can only be updated while a job is in progress.');
  }
  if (!providerId || booking.technicianId !== providerId) {
    throw new Error('This booking is not assigned to this provider.');
  }
  const note = progress.trim();
  if (!note) {
    throw new Error('Enter a repair progress update.');
  }
  if (note.length > 250) {
    throw new Error('Progress updates must be 250 characters or fewer.');
  }
  const latestProgress = [...booking.timeline]
    .reverse()
    .find((event) => event.status === 'IN_PROGRESS');
  if (latestProgress?.note === note) {
    throw new Error('This progress update has already been recorded.');
  }
  return note;
}
