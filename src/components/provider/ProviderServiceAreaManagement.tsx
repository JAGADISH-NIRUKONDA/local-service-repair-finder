'use client';

import { useState } from 'react';
import { CircleCheck, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { validateProviderServiceAreas } from '@/lib/providerServiceAreas';
import type { ProviderServiceArea, Technician } from '@/lib/types';

interface AreaDraft {
  city: string;
  locality: string;
  postalCode: string;
}

const EMPTY_DRAFT: AreaDraft = { city: '', locality: '', postalCode: '' };

export function ProviderServiceAreaManagement({
  technician,
  onSave,
}: {
  technician: Technician;
  onSave: (technicianId: string, areas: ProviderServiceArea[]) => Promise<void>;
}) {
  const [areas, setAreas] = useState<ProviderServiceArea[]>(() => technician.serviceAreas ?? []);
  const [draft, setDraft] = useState<AreaDraft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const resetDraft = () => {
    setDraft(EMPTY_DRAFT);
    setEditingId(null);
  };

  const addOrUpdate = () => {
    setMessage(null);
    const values = {
      city: draft.city.trim(),
      locality: draft.locality.trim(),
      postalCode: draft.postalCode.trim(),
    };
    if (!values.city && !values.locality && !values.postalCode) {
      setMessage({ kind: 'error', text: 'Enter a city, locality, or PIN code.' });
      return;
    }
    const remaining = areas.filter((area) => area.id !== editingId);
    const next: ProviderServiceArea[] = [
      ...remaining,
      {
        id: editingId ?? crypto.randomUUID(),
        ...values,
        isPrimary: editingId
          ? areas.find((area) => area.id === editingId)?.isPrimary ?? false
          : areas.length === 0,
      },
    ];
    try {
      setAreas(validateProviderServiceAreas(next));
      resetDraft();
      setMessage({ kind: 'success', text: 'Service area added to your changes. Save to apply it.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Check the service area and try again.' });
    }
  };

  const startEdit = (area: ProviderServiceArea) => {
    setEditingId(area.id);
    setDraft({ city: area.city, locality: area.locality, postalCode: area.postalCode });
    setMessage(null);
  };

  const remove = (id: string) => {
    const next = areas.filter((area) => area.id !== id);
    if (areas.find((area) => area.id === id)?.isPrimary && next.length) {
      next[0] = { ...next[0], isPrimary: true };
    }
    setAreas(next);
    if (editingId === id) resetDraft();
    setMessage({ kind: 'success', text: 'Service area removed from your changes. Save to apply it.' });
  };

  const setPrimary = (id: string) => {
    setAreas((current) => current.map((area) => ({ ...area, isPrimary: area.id === id })));
    setMessage(null);
  };

  const save = async () => {
    let validated: ProviderServiceArea[];
    try {
      validated = validateProviderServiceAreas(areas);
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Check the service areas and try again.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await onSave(technician.id, validated);
      setAreas(validated);
      setMessage({ kind: 'success', text: 'Service areas saved.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Could not save service areas. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="provider-service-areas-title">
      <Card className="p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <MapPin aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h2 id="provider-service-areas-title" className="font-heading text-lg font-extrabold text-slate-900">Service Areas</h2>
            <p className="mt-1 text-sm text-slate-500">Manage the cities, localities, and PIN codes where you take bookings.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-900">{editingId ? 'Edit service area' : 'Add service area'}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <ServiceAreaField label="City" value={draft.city} onChange={(city) => setDraft((current) => ({ ...current, city }))} placeholder="City" maxLength={80} />
              <ServiceAreaField label="Locality" value={draft.locality} onChange={(locality) => setDraft((current) => ({ ...current, locality }))} placeholder="Neighborhood or locality" maxLength={80} />
              <ServiceAreaField label="PIN code" value={draft.postalCode} onChange={(postalCode) => setDraft((current) => ({ ...current, postalCode }))} placeholder="6-digit PIN" maxLength={6} inputMode="numeric" />
            </div>
            <p className="text-[11px] leading-4 text-slate-500">Enter at least one location field. PIN codes use the 6-digit format.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={addOrUpdate} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#2563EB] ring-1 ring-blue-200 hover:bg-blue-50">
                {editingId ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {editingId ? 'Update area' : 'Add area'}
              </button>
              {editingId && <button type="button" onClick={resetDraft} className="min-h-9 rounded-xl px-3 text-xs font-semibold text-slate-500 hover:bg-white">Cancel edit</button>}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">Configured service locations</h3>
            {technician.area && (
              <p className="mt-2 text-xs text-slate-500">Current profile location: <span className="font-semibold text-slate-700">{technician.area}</span></p>
            )}
            {areas.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                <MapPin className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-700">No service areas configured</p>
                <p className="mt-1 text-xs text-slate-500">Add a city, locality, or PIN code to define where you serve.</p>
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {areas.map((area) => (
                  <li key={area.id} className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                        {area.isPrimary && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />}
                        {areaLabel(area)}
                        {area.isPrimary && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">Primary</span>}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1">
                      {!area.isPrimary && <button type="button" onClick={() => setPrimary(area.id)} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50">Set primary</button>}
                      <button type="button" onClick={() => startEdit(area)} aria-label={`Edit ${areaLabel(area)}`} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">Edit</button>
                      <button type="button" onClick={() => remove(area.id)} aria-label={`Remove ${areaLabel(area)}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" />Remove</button>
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
          <button type="button" onClick={() => void save()} disabled={saving} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 focus-visible:ring-offset-2">
            {saving ? 'Saving…' : 'Save service areas'}
          </button>
        </div>
      </Card>
    </section>
  );
}

function ServiceAreaField({ label, value, onChange, placeholder, maxLength, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; maxLength?: number; inputMode?: 'numeric' }) {
  return (
    <label className="min-w-0 text-xs font-semibold text-slate-600">
      {label}
      <input type="text" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={maxLength} inputMode={inputMode} className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10" />
    </label>
  );
}

function areaLabel(area: ProviderServiceArea): string {
  return [area.locality, area.city, area.postalCode].filter(Boolean).join(', ');
}
