import { NextRequest, NextResponse } from 'next/server';
import { createBooking, getSnapshot } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = getSnapshot();
  return NextResponse.json({ bookings: snapshot.bookings });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerPhone,
      categoryId,
      technicianId,
      problemSummary,
      scheduledSlot,
      scheduledDate,
      scheduledStartTime,
      scheduledEndTime,
      address,
      landmark,
    } = body;

    if (
      !categoryId ||
      !technicianId ||
      !scheduledSlot ||
      !scheduledDate ||
      !scheduledStartTime ||
      !scheduledEndTime ||
      !address?.trim()
    ) {
      return NextResponse.json(
        {
          error:
            'categoryId, technicianId, scheduledSlot, schedule date and times, and address are required',
        },
        { status: 400 }
      );
    }

    const booking = createBooking({
      customerName,
      customerPhone,
      categoryId,
      technicianId,
      problemSummary: problemSummary || 'General inspection & repair',
      scheduledSlot,
      scheduledDate,
      scheduledStartTime,
      scheduledEndTime,
      address,
      landmark,
    });

    return NextResponse.json(
      { booking, snapshot: getSnapshot() },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to create booking';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
