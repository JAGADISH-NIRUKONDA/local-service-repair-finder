import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot, updateCategoryRate } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = getSnapshot();
  return NextResponse.json({ categories: snapshot.categories });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { categoryId, baseInspectionFee, standardServiceCharge } = body;

    if (!categoryId || typeof baseInspectionFee !== 'number') {
      return NextResponse.json(
        { error: 'categoryId and numeric baseInspectionFee are required' },
        { status: 400 }
      );
    }

    const updated = updateCategoryRate(
      categoryId,
      baseInspectionFee,
      typeof standardServiceCharge === 'number'
        ? standardServiceCharge
        : undefined
    );

    return NextResponse.json({ category: updated, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update category rate';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
