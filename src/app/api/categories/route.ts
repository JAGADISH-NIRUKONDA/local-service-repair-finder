import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot, updateCategoryRate } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = getSnapshot();
  return NextResponse.json({ categories: snapshot.categories });
}

export async function PATCH(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Request body must be valid JSON' }, { status: 400 });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid category update' }, { status: 400 });
    }

    const { categoryId, baseInspectionFee, standardServiceCharge } = body as {
      categoryId?: unknown;
      baseInspectionFee?: unknown;
      standardServiceCharge?: unknown;
    };

    if (!categoryId || typeof baseInspectionFee !== 'number') {
      return NextResponse.json(
        { error: 'categoryId and numeric baseInspectionFee are required' },
        { status: 400 }
      );
    }

    if (
      typeof categoryId !== 'string' ||
      !categoryId.trim() ||
      !Number.isFinite(baseInspectionFee) ||
      baseInspectionFee < 0 ||
      (standardServiceCharge !== undefined &&
        (typeof standardServiceCharge !== 'number' ||
          !Number.isFinite(standardServiceCharge) ||
          standardServiceCharge < 0))
    ) {
      return NextResponse.json({ error: 'Invalid category rate values' }, { status: 400 });
    }

    const updated = updateCategoryRate(
      categoryId.trim(),
      baseInspectionFee,
      standardServiceCharge as number | undefined
    );

    return NextResponse.json({ category: updated, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update category rate';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
