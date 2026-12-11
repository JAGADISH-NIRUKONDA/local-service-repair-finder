'use client';

import { useState } from 'react';
import { CalendarOff, CircleCheck, Pencil, Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { ProviderHoliday, Technician } from '@/lib/types';

export function ProviderHolidayManagement({
  technician,
  onSave,
}: {
  technician: Technician;
  onSave: (technicianId: string, holidays: ProviderHoliday[]) => Promise<void>;
}) {
  const [holidays, setHolidays] = useState<ProviderHoliday[]>(() => technician.holidays ?? []);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const today = localDateKey(new Date());
  const upcoming = [...holidays].filter((holiday) => holiday.date >= today).sort((a, b) => a.date.localeCompare(b.date));

  const addOrUpdateHoliday = () => {
    setMessage(null);
    if (!isCalendarDate(date) || date < today) {
      setMessage({ kind: 'error', text: 'Choose a valid date today or later.' });
      return;
    }
    const remaining = holidays.filter((holiday) => holiday.date !== editingDate);
    if (remaining.some((holiday) => holiday.date === date)) {
      setMessage({ kind: 'error', text: 'A holiday is already set for this date.' });
      return;
    }
    const next = [...remaining, reason.trim() ? { date, reason: reason.trim() } : { date }]
      .sort((a, b) => a.date.localeCompare(b.date));
    setHolidays(next);
    resetDraft();
    setMessage({ kind: 'success', text: 'Holiday added to your changes. Save to apply it.' });
  };

  const editHoliday = (holiday: ProviderHoliday) => {
    setDate(holiday.date);
    setReason(holiday.reason ?? '');
    setEditingDate(holiday.date);
    setMessage(null);
  };

  const deleteHoliday = (holidayDate: string) => {
    setHolidays((current) => current.filter((holiday) => holiday.date !== holidayDate));
    if (editingDate === holidayDate) resetDraft();
    setMessage({ kind: 'success', text: 'Holiday removed from your changes. Save to apply it.' });
  };

  const resetDraft = () => {
    setDate('');
    setReason('');
    setEditingDate(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await onSave(technician.id, holidays);
      setMessage({ kind: 'success', text: 'Holiday changes saved. Booking availability has been updated.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Could not save holidays. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="provider-holidays-title">
      <Card className="p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <CalendarOff aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h2 id="provider-holidays-title" className="font-heading text-lg font-extrabold text-slate-900">Holiday Management</h2>
            <p className="mt-1 text-sm text-slate-500">Block booking slots on days you plan to take off.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-900">{editingDate ? 'Edit holiday' : 'Add a holiday'}</h3>
            <label className="block text-xs font-semibold text-slate-600">
              Date
              <input
                type="date"
                min={today}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Reason <span className="font-normal text-slate-400">(optional)</span>
              <input
                type="text"
                maxLength={200}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="For example, family event"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={addOrUpdateHoliday}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#2563EB] ring-1 ring-blue-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
              >
                {editingDate ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {editingDate ? 'Update holiday' : 'Add holiday'}
              </button>
              {editingDate && (
                <button type="button" onClick={resetDraft} className="min-h-9 rounded-xl px-3 text-xs font-semibold text-slate-500 hover:bg-white">
                  Cancel edit
                </button>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">Upcoming holidays</h3>
            {upcoming.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                <CalendarOff className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-700">No holidays scheduled</p>
                <p className="mt-1 text-xs text-slate-500">Add a date to block new booking slots.</p>
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {upcoming.map((holiday) => (
                  <li key={holiday.date} className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800">{formatDate(holiday.date)}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{holiday.reason || 'No reason provided'}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => editHoliday(holiday)} aria-label={`Edit holiday ${holiday.date}`} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">Edit</button>
                      <button type="button" onClick={() => deleteHoliday(holiday.date)} aria-label={`Delete holiday ${holiday.date}`} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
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
            {saving ? 'Saving…' : 'Save holidays'}
          </button>
        </div>
      </Card>
    </section>
  );
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('en', { dateStyle: 'full' }).format(new Date(year, month - 1, day));
}
