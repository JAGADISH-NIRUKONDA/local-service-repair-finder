import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot, updateTechnician } from '@/lib/store';
import { KycStatus } from '@/lib/types';
import { validateAvailabilityUpdate } from '@/lib/providerAvailability';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = getSnapshot();
  return NextResponse.json({ technicians: snapshot.technicians });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid technician update' }, { status: 400 });
    }
    const { technicianId, isOnline, kycStatus } = body as {
      technicianId?: string;
      isOnline?: boolean;
      kycStatus?: KycStatus;
    };
    const hasAvailability =
      Object.prototype.hasOwnProperty.call(body, 'unavailableFrom') ||
      Object.prototype.hasOwnProperty.call(body, 'unavailableUntil') ||
      Object.prototype.hasOwnProperty.call(body, 'unavailabilityReason');

    if (!technicianId) {
      return NextResponse.json(
        { error: 'technicianId is required' },
        { status: 400 }
      );
    }

    const availability = hasAvailability
      ? validateAvailabilityUpdate({
          isOnline,
          unavailableFrom: body.unavailableFrom,
          unavailableUntil: body.unavailableUntil,
          unavailabilityReason: body.unavailabilityReason,
        })
      : undefined;
    const technician = updateTechnician(technicianId, {
      isOnline,
      kycStatus,
      availability,
    });
    return NextResponse.json({ technician, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update technician';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
