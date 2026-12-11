'use client';

import { useState } from 'react';
import { CalendarDays, CircleCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { emptyWorkingHours, validateWeeklyWorkingHours, WORK_DAYS, type WeeklyWorkingHours } from '@/lib/providerWorkingHours';
import type { Technician } from '@/lib/types';

export function ProviderWorkingHours({
  technician,
  onSave,
}: {
  technician: Technician;
  onSave: (technicianId: string, hours: WeeklyWorkingHours) => Promise<void>;
}) {
  const [hours, setHours] = useState<WeeklyWorkingHours>(() => technician.workingHours ?? emptyWorkingHours());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const updateDay = (key: keyof WeeklyWorkingHours, patch: Partial<WeeklyWorkingHours[keyof WeeklyWorkingHours]>) => {
    setHours((current) => ({ ...current, [key]: { ...current[key], ...patch } }));
    setMessage(null);
  };

  const save = async () => {
    let validated: WeeklyWorkingHours;
    try {
      validated = validateWeeklyWorkingHours(hours);
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Review the working hours and try again.' });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      await onSave(technician.id, validated);
      setHours(validated);
      setMessage({ kind: 'success', text: 'Working hours saved and booking slots updated.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Could not save working hours. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const configured = technician.workingHours;
  const configuredDays = WORK_DAYS.filter((day) => configured?.[day.key]?.enabled);
  const selectedDays = WORK_DAYS.filter((day) => hours[day.key].enabled);

  return (
    <section aria-labelledby="provider-working-hours-title" className="space-y-4">
      <Card className="p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <CalendarDays aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h2 id="provider-working-hours-title" className="font-heading text-lg font-extrabold text-slate-900">Working Hours</h2>
            <p className="mt-1 text-sm leading-5 text-slate-500">Set the times customers can book you. New booking slots are generated from these hours.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50 p-4 sm:col-span-2 xl:col-span-3">
            <h3 className="text-sm font-bold text-slate-900">Working Days</h3>
            <p className="mt-1 text-xs text-slate-500">Select the days you accept bookings. At least one day is required.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {WORK_DAYS.map((day) => (
                <label
                  key={day.key}
                  className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${hours[day.key].enabled ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-[#E2E8F0] bg-white text-slate-600'}`}
                >
                  {day.label}
                  <input
                    type="checkbox"
                    checked={hours[day.key].enabled}
                    onChange={(event) => updateDay(day.key, { enabled: event.target.checked })}
                    aria-label={`${day.label} working day`}
                    className="h-4 w-4 shrink-0 rounded border-slate-300 accent-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Selected:</span>
              {selectedDays.length ? (
                selectedDays.map((day) => (
                  <span key={day.key} className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200">{day.label}</span>
                ))
              ) : (
                <span className="text-amber-700">No days selected</span>
              )}
            </div>
          </div>

          {WORK_DAYS.map((day) => {
            const value = hours[day.key];
            return (
              <div key={day.key} className="min-w-0 rounded-2xl border border-[#E2E8F0] p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-slate-900">{day.label}</span>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${value.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {value.enabled ? 'Working' : 'Day off'}
                  </span>
                </div>

                {value.enabled ? (
                  <div className="mt-3 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <TimeField label="Starts" value={value.start} onChange={(start) => updateDay(day.key, { start })} />
                      <TimeField label="Ends" value={value.end} onChange={(end) => updateDay(day.key, { end })} />
                    </div>
                    <div className="border-t border-slate-100 pt-2.5">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Break (optional)</p>
                      <div className="grid grid-cols-2 gap-2">
                        <TimeField label="From" value={value.breakStart} onChange={(breakStart) => updateDay(day.key, { breakStart })} />
                        <TimeField label="Until" value={value.breakEnd} onChange={(breakEnd) => updateDay(day.key, { breakEnd })} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">No booking times on this day.</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div aria-live="polite" className={`min-h-5 text-sm ${message?.kind === 'error' ? 'text-red-700' : 'text-emerald-700'}`}>
            {message?.kind === 'success' && <CircleCheck className="mr-1 inline h-4 w-4" aria-hidden="true" />}
            {message?.text}
          </div>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 focus-visible:ring-offset-2"
          >
            {saving ? 'Saving…' : 'Save working hours'}
          </button>
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <h3 className="text-sm font-bold text-slate-900">Currently configured</h3>
        {configuredDays.length ? (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {configuredDays.map((day) => {
              const value = configured![day.key];
              return (
                <li key={day.key} className="flex flex-col rounded-xl bg-slate-50 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                  <span className="font-semibold text-slate-700">{day.label}</span>
                  <span className="text-slate-500">{value.start}–{value.end}{value.breakStart && value.breakEnd ? ` · break ${value.breakStart}–${value.breakEnd}` : ''}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No working hours saved yet. Booking slots remain unavailable until you configure and save working days.</p>
        )}
      </Card>
    </section>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="min-w-0 text-[11px] font-semibold text-slate-500">
      {label}
      <input
        type="time"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-9 w-full min-w-0 rounded-lg border border-[#E2E8F0] bg-white px-2 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
      />
    </label>
  );
}
