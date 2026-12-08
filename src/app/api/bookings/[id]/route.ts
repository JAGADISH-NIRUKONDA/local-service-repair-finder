import { NextRequest, NextResponse } from 'next/server';
import { getBookingById, getSnapshot, updateBooking } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const booking = getBookingById(id);
  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }
  return NextResponse.json({ booking, snapshot: getSnapshot() });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const booking = updateBooking(id, body);
    return NextResponse.json({ booking, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update booking';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
