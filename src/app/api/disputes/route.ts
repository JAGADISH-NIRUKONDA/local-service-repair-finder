import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot, resolveDispute } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Request body must be valid JSON' }, { status: 400 });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid dispute update' }, { status: 400 });
    }

    const { disputeId, status } = body as {
      disputeId?: unknown;
      status?: unknown;
    };

    if (
      typeof disputeId !== 'string' ||
      !disputeId.trim() ||
      (status !== 'RESOLVED' && status !== 'REFUNDED')
    ) {
      return NextResponse.json(
        { error: 'disputeId and valid status (RESOLVED | REFUNDED) are required' },
        { status: 400 }
      );
    }

    const dispute = resolveDispute(disputeId.trim(), status);
    return NextResponse.json({ dispute, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update dispute';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
