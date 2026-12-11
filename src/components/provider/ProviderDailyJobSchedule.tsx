'use client';

import { useState } from 'react';
import {
  CalendarDays,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  UserRound,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Booking, ServiceCategory } from '@/lib/types';
import { getProviderDailySchedule } from '@/lib/providerDailyJobSchedule';

interface ProviderDailyJobScheduleProps {
  bookings: Booking[];
  categories: ServiceCategory[];
  providerId: string;
  loading: boolean;
  error: string | null;
}

export function ProviderDailyJobSchedule({
  bookings,
  categories,
  providerId,
  loading,
  error,
}: ProviderDailyJobScheduleProps) {
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const appointments = getProviderDailySchedule(bookings, providerId, selectedDate);
  const date = parseDateKey(selectedDate);

  const moveDate = (days: number) => {
    const nextDate = parseDateKey(selectedDate);
    nextDate.setDate(nextDate.getDate() + days);
    setSelectedDate(toDateKey(nextDate));
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4.5 w-4.5 text-[#2563EB]" aria-hidden="true" />
          <h2 className="font-heading text-lg font-bold text-slate-900">Daily Job Schedule</h2>
          <Badge variant="blue" className="tabular-nums">{appointments.length} jobs</Badge>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => moveDate(-1)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <label className="sr-only" htmlFor="provider-schedule-date">Select schedule date</label>
          <input
            id="provider-schedule-date"
            type="date"
            value={selectedDate}
            onChange={(event) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) {
                setSelectedDate(event.target.value);
              }
            }}
            className="h-9 min-w-0 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-slate-700 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          <button
            type="button"
            aria-label="Next day"
            onClick={() => moveDate(1)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="text-xs font-medium text-slate-500">
        {formatSelectedDate(date)}
      </p>

      {error && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Schedule refresh failed: {error}. Displayed bookings may be out of date.
        </p>
      )}

      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" aria-label="Loading daily schedule" />
      ) : appointments.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="font-heading text-sm font-bold text-slate-800">No jobs scheduled for this day</p>
          <p className="mt-1 text-xs text-slate-500">Choose another date to view your appointments.</p>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {appointments.map((job) => {
            const category = categories.find((item) => item.id === job.categoryId);
            return (
              <Card key={job.id} className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-start">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-xs font-bold text-[#2563EB] tabular-nums">{job.id}</span>
                    <Badge variant={statusVariant(job.status)}>{job.status.replaceAll('_', ' ')}</Badge>
                  </div>
                  <p className="font-heading text-sm font-bold text-slate-900">
                    {category?.name ?? 'Service'}{job.problemSummary ? ` · ${job.problemSummary}` : ''}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-slate-600">
                    <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>{job.customerName || 'Customer name unavailable'}</span>
                  </p>
                  <p className="flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="break-words">{job.address || 'Address unavailable'}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-sm font-bold text-[#1D4ED8] sm:flex-col sm:items-end sm:gap-1">
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  <span>{formatAppointmentTime(job.scheduledStartTime, job.scheduledEndTime, job.scheduledSlot)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatSelectedDate(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function formatAppointmentTime(start?: string, end?: string, fallback?: string): string {
  const validTime = (value: string | undefined): value is string =>
    typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const formatTime = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })
      .format(new Date(2000, 0, 1, hours, minutes));
  };

  if (validTime(start) && validTime(end)) {
    return `${formatTime(start)} – ${formatTime(end)}`;
  }
  if (validTime(start)) return formatTime(start);
  return fallback || 'Time unavailable';
}

function statusVariant(status: Booking['status']): 'amber' | 'blue' | 'emerald' | 'red' {
  if (status === 'COMPLETED') return 'emerald';
  if (status === 'IN_PROGRESS' || status === 'ON_THE_WAY') return 'blue';
  if (status === 'DECLINED') return 'red';
  return 'amber';
}
