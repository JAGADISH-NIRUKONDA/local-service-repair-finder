import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot, updateTechnician } from '@/lib/store';
import { KycStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = getSnapshot();
  return NextResponse.json({ technicians: snapshot.technicians });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { technicianId, isOnline, kycStatus } = body as {
      technicianId?: string;
      isOnline?: boolean;
      kycStatus?: KycStatus;
    };

    if (!technicianId) {
      return NextResponse.json(
        { error: 'technicianId is required' },
        { status: 400 }
      );
    }

    const technician = updateTechnician(technicianId, { isOnline, kycStatus });
    return NextResponse.json({ technician, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update technician';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
