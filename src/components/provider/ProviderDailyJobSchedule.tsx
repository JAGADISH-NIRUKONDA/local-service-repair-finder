'use client';

import { useState } from 'react';
import Link from 'next/link';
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
import {
  getProviderDailySchedule,
  getProviderWeeklySchedule,
} from '@/lib/providerDailyJobSchedule';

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
  const [view, setView] = useState<'day' | 'week'>('day');
  const appointments = getProviderDailySchedule(bookings, providerId, selectedDate);
  const week = getProviderWeeklySchedule(bookings, providerId, selectedDate);
  const weekJobCount = week.reduce((total, day) => total + day.bookings.length, 0);
  const date = parseDateKey(selectedDate);

  const moveDate = (days: number) => {
    const nextDate = parseDateKey(selectedDate);
    nextDate.setDate(nextDate.getDate() + days * (view === 'week' ? 7 : 1));
    setSelectedDate(toDateKey(nextDate));
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4.5 w-4.5 text-[#2563EB]" aria-hidden="true" />
          <h2 className="font-heading text-lg font-bold text-slate-900">Provider Job Schedule</h2>
          <Badge variant="blue" className="tabular-nums">
            {view === 'day' ? appointments.length : weekJobCount} jobs
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-slate-50 p-0.5">
            {(['day', 'week'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${view === option ? 'bg-white text-[#2563EB] shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {option}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={view === 'week' ? 'Previous week' : 'Previous day'}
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
            aria-label={view === 'week' ? 'Next week' : 'Next day'}
            onClick={() => moveDate(1)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="text-xs font-medium text-slate-500">
        {view === 'week'
          ? formatWeekRange(week[0]?.date, week[6]?.date)
          : formatSelectedDate(date)}
      </p>

      {error && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Schedule refresh failed: {error}. Displayed bookings may be out of date.
        </p>
      )}

      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" aria-label="Loading daily schedule" />
      ) : (view === 'day' ? appointments.length === 0 : weekJobCount === 0) ? (
        <Card className="p-6 text-center">
          <p className="font-heading text-sm font-bold text-slate-800">
            {view === 'day' ? 'No jobs scheduled for this day' : 'No jobs scheduled this week'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Choose another date to view your appointments.</p>
        </Card>
      ) : view === 'week' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {week.map((day) => (
            <Card key={day.date} className="overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] bg-slate-50/70 px-4 py-3">
                <h3 className="font-heading text-sm font-bold text-slate-900">
                  {formatDayHeading(parseDateKey(day.date))}
                </h3>
                <Badge variant={day.bookings.length > 0 ? 'blue' : 'slate'}>
                  {day.bookings.length} {day.bookings.length === 1 ? 'job' : 'jobs'}
                </Badge>
              </div>
              {day.bookings.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-500">No jobs</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {day.bookings.map((job) => {
                    const category = categories.find((item) => item.id === job.categoryId);
                    return (
                      <li key={job.id}>
                        <Link
                          href={`/bookings/${job.id}`}
                          className="flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-blue-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]/40"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-bold text-slate-800">
                              {formatAppointmentTime(job.scheduledStartTime, job.scheduledEndTime, job.scheduledSlot)}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-slate-600">
                              {category?.name ?? 'Service'}{job.problemSummary ? ` · ${job.problemSummary}` : ''}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                              {job.customerName || 'Customer name unavailable'}
                            </span>
                          </span>
                          <Badge variant={statusVariant(job.status)} className="shrink-0">
                            {job.status.replaceAll('_', ' ')}
                          </Badge>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          ))}
        </div>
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

function formatWeekRange(start?: string, end?: string): string {
  if (!start || !end) return 'Selected week';
  const startDate = parseDateKey(start);
  const endDate = parseDateKey(end);
  const formatter = new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    ...(startDate.getFullYear() === endDate.getFullYear() ? {} : { year: 'numeric' as const }),
  });
  const startLabel = formatter.format(startDate);
  const endLabel = formatter.format(endDate);
  return startDate.getFullYear() === endDate.getFullYear()
    ? `${startLabel} – ${endLabel}, ${endDate.getFullYear()}`
    : `${startLabel} – ${endLabel}`;
}

function formatDayHeading(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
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
