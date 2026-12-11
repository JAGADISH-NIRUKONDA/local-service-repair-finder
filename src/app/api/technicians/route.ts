import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot, updateTechnician } from '@/lib/store';
import { KycStatus } from '@/lib/types';
import { validateAvailabilityUpdate } from '@/lib/providerAvailability';
import { validateWeeklyWorkingHours } from '@/lib/providerWorkingHours';
import { validateProviderHolidays } from '@/lib/providerHolidays';
import { validateProviderServiceAreas } from '@/lib/providerServiceAreas';
import { validateDailyJobCapacity } from '@/lib/providerJobCapacity';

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
    const hasWorkingHours = Object.prototype.hasOwnProperty.call(body, 'workingHours');
    const hasHolidays = Object.prototype.hasOwnProperty.call(body, 'holidays');
    const hasServiceAreas = Object.prototype.hasOwnProperty.call(body, 'serviceAreas');
    const hasDailyJobCapacity = Object.prototype.hasOwnProperty.call(body, 'dailyJobCapacity');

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
    const workingHours = hasWorkingHours
      ? validateWeeklyWorkingHours(body.workingHours)
      : undefined;
    const holidays = hasHolidays
      ? validateProviderHolidays(body.holidays)
      : undefined;
    const serviceAreas = hasServiceAreas
      ? validateProviderServiceAreas(body.serviceAreas)
      : undefined;
    const dailyJobCapacity = hasDailyJobCapacity
      ? validateDailyJobCapacity(body.dailyJobCapacity)
      : undefined;
    const technician = updateTechnician(technicianId, {
      isOnline,
      kycStatus,
      availability,
      workingHours,
      holidays,
      serviceAreas,
      dailyJobCapacity,
    });
    return NextResponse.json({ technician, snapshot: getSnapshot() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to update technician';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
