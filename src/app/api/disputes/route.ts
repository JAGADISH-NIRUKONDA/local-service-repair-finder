import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot, resolveDispute } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { disputeId, status } = body as {
      disputeId?: string;
      status?: 'RESOLVED' | 'REFUNDED';
    };

    if (!disputeId || (status !== 'RESOLVED' && status !== 'REFUNDED')) {
      return NextResponse.json(
        { error: 'disputeId and valid status (RESOLVED | REFUNDED) are required' },
        { status: 400 }
      );
    }

    const dispute = resolveDispute(disputeId, status);
    return NextResponse.json({ dispute, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update dispute';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
