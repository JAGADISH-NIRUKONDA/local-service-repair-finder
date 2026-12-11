'use client';

import { useMemo, useState } from 'react';
import { BriefcaseBusiness, CircleCheck, TriangleAlert } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { countDailyProviderJobs, getCapacityDates, validateDailyJobCapacity } from '@/lib/providerJobCapacity';
import type { Booking, Technician } from '@/lib/types';

export function ProviderDailyJobCapacity({
  technician,
  bookings,
  onSave,
}: {
  technician: Technician;
  bookings: Booking[];
  onSave: (technicianId: string, capacity: number) => Promise<void>;
}) {
  const [capacityInput, setCapacityInput] = useState(
    technician.dailyJobCapacity?.toString() ?? ''
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const days = useMemo(() => getCapacityDates(), []);
  const capacity = technician.dailyJobCapacity;

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let validatedCapacity: number;
    try {
      validatedCapacity = validateDailyJobCapacity(Number(capacityInput));
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Enter a positive whole number.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      await onSave(technician.id, validatedCapacity);
      setMessage({ kind: 'success', text: 'Daily job capacity saved.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Could not save capacity. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="provider-daily-capacity-title" className="space-y-4">
      <Card className="p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <BriefcaseBusiness aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h2 id="provider-daily-capacity-title" className="font-heading text-lg font-extrabold text-slate-900">Daily Job Capacity</h2>
            <p className="mt-1 text-sm text-slate-500">Set the maximum number of bookings you can take per day.</p>
          </div>
        </div>

        <form onSubmit={save} className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-slate-50 p-4 sm:flex-row sm:items-end sm:justify-between">
          <label className="w-full text-xs font-semibold text-slate-600 sm:max-w-xs">
            Maximum jobs per day
            <input
              type="number"
              min={1}
              step={1}
              required
              value={capacityInput}
              onChange={(event) => {
                setCapacityInput(event.target.value);
                setMessage(null);
              }}
              placeholder="Enter a positive whole number"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
            />
          </label>
          <button type="submit" disabled={saving} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 focus-visible:ring-offset-2">
            {saving ? 'Saving…' : 'Save capacity'}
          </button>
        </form>

        <div aria-live="polite" className={`mt-2 min-h-5 text-sm ${message?.kind === 'error' ? 'text-red-700' : 'text-emerald-700'}`}>
          {message?.text}
        </div>

        {capacity === undefined && (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
            No daily limit is configured yet, so bookings are not currently capped. Set a limit to manage your daily workload.
          </p>
        )}

        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Booked jobs and remaining slots</h3>
            <span className="text-[11px] text-slate-500">Next 7 days</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {days.map((day) => {
              const booked = countDailyProviderJobs(bookings, technician.id, day.date);
              const remaining = capacity === undefined ? null : Math.max(0, capacity - booked);
              const full = capacity !== undefined && booked >= capacity;
              return (
                <div key={day.date} className={`rounded-xl border p-3 ${full ? 'border-amber-200 bg-amber-50/70' : 'border-[#E2E8F0] bg-white'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800">{day.label}</p>
                    {full ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-800"><TriangleAlert className="h-3 w-3" />Capacity full</span>
                    ) : capacity !== undefined ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700"><CircleCheck className="h-3 w-3" />Available</span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">Limit not set</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <p className="text-xs text-slate-600"><span className="font-heading text-lg font-extrabold tabular-nums text-slate-900">{booked}</span> booked</p>
                    <p className="text-xs text-slate-600"><span className="font-heading text-lg font-extrabold tabular-nums text-slate-900">{remaining ?? '—'}</span> remaining{capacity !== undefined ? ` of ${capacity}` : ''}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-4 text-slate-500">Counts include booked, assigned, en route, in-progress, and completed jobs for that day. Declined requests do not use capacity.</p>
        </div>
      </Card>
    </section>
  );
}
