'use client';

import { useState } from 'react';
import { CalendarClock, CircleCheck, Clock3, Power } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import type { Technician } from '@/lib/types';
import { toAvailabilityIso, toLocalDateTimeInput } from '@/lib/providerAvailability';

interface AvailabilityForm {
  isOnline: boolean;
  temporary: boolean;
  from: string;
  until: string;
  reason: string;
}

export function ProviderAvailabilityManagement({
  technician,
  onSave,
}: {
  technician: Technician;
  onSave: (input: {
    technicianId: string;
    isOnline: boolean;
    unavailableFrom: string | null;
    unavailableUntil: string | null;
    unavailabilityReason: string;
  }) => Promise<void>;
}) {
  const [form, setForm] = useState<AvailabilityForm>(() => formFromTechnician(technician));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const update = (partial: Partial<AvailabilityForm>) => {
    setForm((current) => ({ ...current, ...partial }));
    setMessage(null);
  };

  const handleSave = async () => {
    const from = form.temporary ? toAvailabilityIso(form.from) : null;
    const until = form.temporary ? toAvailabilityIso(form.until) : null;
    if (form.temporary && (!from || !until || Date.parse(from) >= Date.parse(until))) {
      setMessage({ kind: 'error', text: 'Choose a valid start and end time. The end must be after the start.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      await onSave({
        technicianId: technician.id,
        isOnline: form.isOnline,
        unavailableFrom: from,
        unavailableUntil: until,
        unavailabilityReason: form.temporary ? form.reason.trim() : '',
      });
      setMessage({ kind: 'success', text: 'Availability settings saved.' });
    } catch (error) {
      setMessage({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Could not save availability. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const enabled = technician.manualAvailabilityEnabled ?? technician.isOnline;

  return (
    <section aria-labelledby="availability-management-title">
      <Card className="p-4 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
              <CalendarClock aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <h2 id="availability-management-title" className="font-heading text-lg font-extrabold text-slate-900">
                Availability Management
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">
                Control when customers can send you new booking requests.
              </p>
            </div>
          </div>
          <div className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${technician.isOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
            <span className={`h-2 w-2 rounded-full ${technician.isOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            {technician.isOnline ? 'Available for bookings' : 'Unavailable for bookings'}
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Power className="mt-0.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Accept new bookings</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {enabled ? 'Customers can request your services when no temporary pause is active.' : 'New booking requests are paused.'}
                  </p>
                </div>
              </div>
              <Switch
                checked={form.isOnline}
                onCheckedChange={(checked) => update({ isOnline: checked })}
                ariaLabel="Enable or disable new bookings"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E2E8F0] p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={form.temporary}
                onChange={(event) => update({ temporary: event.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
              />
              <span>
                <span className="block text-sm font-bold text-slate-900">Schedule temporary unavailability</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">Booking availability pauses only during this date range, then resumes automatically if bookings are enabled.</span>
              </span>
            </label>

            {form.temporary && (
              <div className="grid gap-3 sm:grid-cols-2">
                <DateField label="Unavailable from" value={form.from} onChange={(from) => update({ from })} />
                <DateField label="Available again" value={form.until} onChange={(until) => update({ until })} />
                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                  Reason <span className="font-normal text-slate-400">(optional)</span>
                  <input
                    type="text"
                    maxLength={250}
                    value={form.reason}
                    onChange={(event) => update({ reason: event.target.value })}
                    placeholder="For example, personal leave"
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div aria-live="polite" className={`min-h-5 text-sm ${message?.kind === 'error' ? 'text-red-700' : 'text-emerald-700'}`}>
            {message && (message.kind === 'success' ? <CircleCheck className="mr-1 inline h-4 w-4" aria-hidden="true" /> : <Clock3 className="mr-1 inline h-4 w-4" aria-hidden="true" />)}
            {message?.text}
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 focus-visible:ring-offset-2"
          >
            {saving ? 'Saving…' : 'Save availability'}
          </button>
        </div>
      </Card>
    </section>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="text-xs font-semibold text-slate-600">
      {label}
      <input
        type="datetime-local"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-10 w-full min-w-0 rounded-xl border border-[#E2E8F0] bg-white px-2 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
      />
    </label>
  );
}

function formFromTechnician(technician: Technician): AvailabilityForm {
  return {
    isOnline: technician.manualAvailabilityEnabled ?? technician.isOnline,
    temporary: Boolean(technician.unavailableFrom || technician.unavailableUntil),
    from: toLocalDateTimeInput(technician.unavailableFrom),
    until: toLocalDateTimeInput(technician.unavailableUntil),
    reason: technician.unavailabilityReason ?? '',
  };
}
