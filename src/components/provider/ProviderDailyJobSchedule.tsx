'use client';

import { useState } from 'react';
import {
  CalendarDays,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  UserRound,
} from 'lucide-react';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Booking, ServiceCategory, Technician } from '@/lib/types';
import { getProviderAppointmentDetails } from '@/lib/providerAppointmentDetails';
import { getGoogleMapsSearchUrl } from '@/lib/providerMaps';
import { getAvailableBookingSlots } from '@/lib/providerWorkingHours';
import {
  isProviderRescheduleEligible,
  validateProviderRescheduleSlot,
  type ProviderRescheduleSlot,
} from '@/lib/providerRescheduling';
import {
  getProviderDailySchedule,
  getProviderMonthlySchedule,
  getProviderWeeklySchedule,
  shiftProviderScheduleDate,
  type ProviderScheduleView,
} from '@/lib/providerDailyJobSchedule';

interface ProviderDailyJobScheduleProps {
  bookings: Booking[];
  categories: ServiceCategory[];
  providerId: string;
  technician: Technician;
  loading: boolean;
  error: string | null;
  busyId: string | null;
  onRequestReschedule: (
    bookingId: string,
    providerId: string,
    slot: ProviderRescheduleSlot
  ) => Promise<boolean>;
}

export function ProviderDailyJobSchedule({
  bookings,
  categories,
  providerId,
  technician,
  loading,
  error,
  busyId,
  onRequestReschedule,
}: ProviderDailyJobScheduleProps) {
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [view, setView] = useState<ProviderScheduleView>('day');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [rescheduleSlotId, setRescheduleSlotId] = useState('');
  const [confirmReschedule, setConfirmReschedule] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const appointments = getProviderDailySchedule(bookings, providerId, selectedDate);
  const week = getProviderWeeklySchedule(bookings, providerId, selectedDate);
  const month = getProviderMonthlySchedule(bookings, providerId, selectedDate);
  const weekJobCount = week.reduce((total, day) => total + day.bookings.length, 0);
  const monthJobCount = month.reduce((total, day) => total + day.bookings.length, 0);
  const date = parseDateKey(selectedDate);
  const selectedBooking = selectedBookingId
    ? bookings.find((booking) => booking.id === selectedBookingId)
    : undefined;
  const selectedDetails = selectedBooking
    ? getProviderAppointmentDetails(
        selectedBooking,
        categories.find((category) => category.id === selectedBooking.categoryId)?.name
      )
    : undefined;
  const selectedAddressMapsUrl = selectedDetails
    ? getGoogleMapsSearchUrl(selectedDetails.address)
    : null;
  const rescheduleSlots = selectedBooking
    ? getAvailableBookingSlots(
        technician.workingHours,
        new Date(),
        7,
        technician.holidays
      )
        .filter((slot) => !(
          slot.date === selectedBooking.scheduledDate &&
          slot.startTime === selectedBooking.scheduledStartTime &&
          slot.endTime === selectedBooking.scheduledEndTime
        ))
        .filter((slot) => {
          try {
            validateProviderRescheduleSlot(
              selectedBooking,
              providerId,
              technician,
              bookings,
              {
                scheduledDate: slot.date,
                scheduledStartTime: slot.startTime,
                scheduledEndTime: slot.endTime,
              }
            );
            return true;
          } catch {
            return false;
          }
        })
    : [];
  const selectedRescheduleSlot = rescheduleSlots.find((slot) => slot.id === rescheduleSlotId);

  const requestReschedule = async () => {
    if (!selectedBooking || !selectedRescheduleSlot) {
      setRescheduleError('Choose an available appointment time.');
      return;
    }
    setRescheduleError(null);
    try {
      const saved = await onRequestReschedule(selectedBooking.id, providerId, {
        scheduledDate: selectedRescheduleSlot.date,
        scheduledStartTime: selectedRescheduleSlot.startTime,
        scheduledEndTime: selectedRescheduleSlot.endTime,
      });
      if (saved) {
        setConfirmReschedule(false);
        setRescheduleSlotId('');
      }
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : 'Could not request a new appointment time.');
    }
  };

  const moveDate = (direction: -1 | 1) => {
    setSelectedDate(shiftProviderScheduleDate(selectedDate, view, direction));
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4.5 w-4.5 text-[#2563EB]" aria-hidden="true" />
          <h2 className="font-heading text-lg font-bold text-slate-900">Provider Job Schedule</h2>
          <Badge variant="blue" className="tabular-nums">
            {view === 'day' ? appointments.length : view === 'week' ? weekJobCount : monthJobCount} jobs
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-slate-50 p-0.5">
            {(['day', 'week', 'month'] as const).map((option) => (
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
            aria-label={view === 'month' ? 'Previous month' : view === 'week' ? 'Previous week' : 'Previous day'}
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
            aria-label={view === 'month' ? 'Next month' : view === 'week' ? 'Next week' : 'Next day'}
            onClick={() => moveDate(1)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="text-xs font-medium text-slate-500">
        {view === 'month'
          ? formatMonthHeading(date)
          : view === 'week'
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
      ) : view === 'month' ? (
        <div className="space-y-4">
          <ProviderMonthCalendar days={month} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-slate-900">
              Appointments for {formatSelectedDate(date)}
            </h3>
            <Badge variant="blue" className="tabular-nums">
              {appointments.length} {appointments.length === 1 ? 'job' : 'jobs'}
            </Badge>
          </div>
          {appointments.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="font-heading text-sm font-bold text-slate-800">No jobs scheduled for this date</p>
              <p className="mt-1 text-xs text-slate-500">Select a marked date to view its appointments.</p>
            </Card>
          ) : (
            <div className="grid gap-2 lg:grid-cols-2">
              {appointments.map((job) => {
                const category = categories.find((item) => item.id === job.categoryId);
                return (
                  <Card
                    key={job.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open appointment ${job.id}`}
                    onClick={() => setSelectedBookingId(job.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedBookingId(job.id);
                      }
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left transition-colors hover:border-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-slate-800">
                        {formatAppointmentTime(job.scheduledStartTime, job.scheduledEndTime, job.scheduledSlot)}
                      </span>
                      <span className="mt-1 block truncate text-sm font-semibold text-slate-800">
                        {category?.name ?? 'Service'}{job.problemSummary ? ` · ${job.problemSummary}` : ''}
                      </span>
                    </span>
                    <Badge variant={statusVariant(job.status)} className="shrink-0">
                      {job.status.replaceAll('_', ' ')}
                    </Badge>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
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
                        <button
                          type="button"
                          onClick={() => setSelectedBookingId(job.id)}
                          className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-blue-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]/40"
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
                        </button>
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
              <Card
                key={job.id}
                role="button"
                tabIndex={0}
                aria-label={`Open appointment ${job.id}`}
                onClick={() => setSelectedBookingId(job.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setSelectedBookingId(job.id);
                  }
                }}
                className="flex cursor-pointer flex-col justify-between gap-4 p-4 transition-colors hover:border-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 sm:flex-row sm:items-start"
              >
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

      <Dialog
        open={selectedBookingId !== null}
        onClose={() => setSelectedBookingId(null)}
        title="Appointment Details"
        subtitle={selectedBookingId ? `Booking ${selectedBookingId}` : undefined}
      >
        {loading ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-100" aria-label="Loading appointment details" />
        ) : !selectedDetails ? (
          <div className="space-y-4">
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {error || 'This appointment is no longer available in the schedule.'}
            </p>
            <button
              type="button"
              onClick={() => setSelectedBookingId(null)}
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Back to schedule
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Schedule refresh failed. Details may be out of date.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-heading text-sm font-bold text-[#2563EB] tabular-nums">
                {selectedDetails.bookingId}
              </span>
              <Badge variant={statusVariant(selectedDetails.status)}>
                {selectedDetails.status.replaceAll('_', ' ')}
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <AppointmentDetail label="Customer" value={selectedDetails.customerName || 'Customer name unavailable'} />
              <AppointmentDetail
                label="Service"
                value={selectedDetails.serviceName}
                detail={selectedDetails.problemSummary}
              />
              <AppointmentDetail
                label="Appointment"
                value={formatAppointmentDate(selectedDetails.scheduledDate)}
                detail={formatAppointmentTime(
                  selectedDetails.scheduledStartTime,
                  selectedDetails.scheduledEndTime,
                  selectedDetails.scheduledLabel
                )}
              />
              <AppointmentDetail
                label="Service address"
                value={selectedDetails.address || 'Address unavailable'}
                detail={selectedDetails.landmark ? `Landmark: ${selectedDetails.landmark}` : undefined}
              />
            </div>

            {selectedAddressMapsUrl && (
              <a
                href={selectedAddressMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open customer address in Google Maps"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Open in Maps</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}

            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-slate-50 px-4 py-3">
              <span className="text-sm font-semibold text-slate-600">Booking amount</span>
              <span className="font-heading text-lg font-extrabold text-slate-900">
                <AnimatedNumber value={selectedDetails.price} prefix="INR " />
              </span>
            </div>

            {selectedBooking!.rescheduleRequest && (
              <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-800">Rescheduling request</p>
                  <Badge variant={
                    selectedBooking!.rescheduleRequest!.status === 'APPROVED'
                      ? 'emerald'
                      : selectedBooking!.rescheduleRequest!.status === 'REJECTED'
                      ? 'red'
                      : 'amber'
                  }>
                    {selectedBooking!.rescheduleRequest!.status}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Requested time: {selectedBooking!.rescheduleRequest!.scheduledSlot}
                </p>
                {selectedBooking!.rescheduleRequest!.status === 'PENDING' && (
                  <p className="mt-1 text-xs text-slate-500">The current appointment stays scheduled until the customer responds.</p>
                )}
              </div>
            )}

            {isProviderRescheduleEligible(selectedBooking!.status) &&
              selectedBooking!.rescheduleRequest?.status !== 'PENDING' && (
                <div className="space-y-3 rounded-xl border border-[#E2E8F0] p-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Request a new appointment time</h3>
                    <p className="mt-1 text-xs text-slate-500">The customer must approve before the schedule changes.</p>
                  </div>
                  {!confirmReschedule ? (
                    <>
                      <label htmlFor="provider-reschedule-slot" className="block text-xs font-semibold text-slate-600">
                        Available appointment time
                      </label>
                      <select
                        id="provider-reschedule-slot"
                        value={rescheduleSlotId}
                        onChange={(event) => {
                          setRescheduleSlotId(event.target.value);
                          setRescheduleError(null);
                        }}
                        disabled={Boolean(busyId)}
                        className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                      >
                        <option value="">Select a new time</option>
                        {rescheduleSlots.map((slot) => (
                          <option key={slot.id} value={slot.id}>{slot.label}</option>
                        ))}
                      </select>
                      {rescheduleSlots.length === 0 && (
                        <p className="text-xs text-slate-500">No available times are currently configured for this provider.</p>
                      )}
                      <button
                        type="button"
                        disabled={!selectedRescheduleSlot || Boolean(busyId)}
                        onClick={() => {
                          setRescheduleError(null);
                          setConfirmReschedule(true);
                        }}
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Request new time
                      </button>
                    </>
                  ) : (
                    <div className="space-y-3 rounded-lg bg-slate-50 p-3">
                      <p className="text-sm text-slate-700">
                        Send <strong>{selectedRescheduleSlot?.label}</strong> to the customer for approval?
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => void requestReschedule()}
                          className="inline-flex h-9 items-center justify-center rounded-xl bg-[#2563EB] px-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          {busyId === selectedBooking!.id ? 'Sending…' : 'Confirm request'}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => setConfirmReschedule(false)}
                          className="inline-flex h-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  {rescheduleError && <p role="alert" className="text-xs font-medium text-red-600">{rescheduleError}</p>}
                </div>
              )}

            <button
              type="button"
              onClick={() => setSelectedBookingId(null)}
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Back to schedule
            </button>
          </div>
        )}
      </Dialog>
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

function formatAppointmentDate(value?: string): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Date unavailable';
  const date = parseDateKey(value);
  if (toDateKey(date) !== value) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function AppointmentDetail({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p>
      {detail && <p className="mt-1 break-words text-xs text-slate-500">{detail}</p>}
    </div>
  );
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

function formatMonthHeading(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(date);
}

function ProviderMonthCalendar({
  days,
  selectedDate,
  onSelectDate,
}: {
  days: ReturnType<typeof getProviderMonthlySchedule>;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const firstDay = days[0] ? parseDateKey(days[0].date) : new Date();
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const cellCount = Math.ceil((leadingDays + days.length) / 7) * 7;

  return (
    <Card className="space-y-3 p-3 sm:p-4">
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-slate-500 sm:gap-2 sm:text-xs">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
          <span key={label} className="py-1">{label}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: cellCount }, (_, index) => {
          const day = days[index - leadingDays];
          if (!day) {
            return <div key={`blank-${index}`} aria-hidden="true" className="min-h-14 sm:min-h-20" />;
          }

          const date = parseDateKey(day.date);
          const jobCount = day.bookings.length;
          const selected = day.date === selectedDate;
          return (
            <button
              key={day.date}
              type="button"
              aria-label={`${formatDayHeading(date)}, ${jobCount} ${jobCount === 1 ? 'job' : 'jobs'}`}
              aria-pressed={selected}
              onClick={() => onSelectDate(day.date)}
              className={`flex min-h-14 flex-col items-center gap-1 rounded-xl border p-1.5 text-center sm:min-h-20 sm:p-2 ${selected ? 'border-[#2563EB] bg-blue-50 ring-1 ring-[#2563EB]/20' : 'border-transparent hover:border-blue-100 hover:bg-blue-50/50'}`}
            >
              <span className={`text-xs font-semibold tabular-nums sm:text-sm ${selected ? 'text-[#1D4ED8]' : 'text-slate-700'}`}>
                {date.getDate()}
              </span>
              {jobCount > 0 ? (
                <span className="rounded-full bg-[#2563EB] px-1.5 py-0.5 text-[9px] font-bold leading-none text-white sm:text-[10px]">
                  {jobCount} {jobCount === 1 ? 'job' : 'jobs'}
                </span>
              ) : (
                <span aria-hidden="true" className="text-[9px] text-slate-300 sm:text-[10px]">—</span>
              )}
            </button>
          );
        })}
      </div>
      {days.length > 0 && days.every((day) => day.bookings.length === 0) && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">
          No jobs scheduled this month.
        </p>
      )}
    </Card>
  );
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
