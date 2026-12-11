'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  MapPin,
  Navigation,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Booking, ServiceCategory } from '@/lib/types';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { BookingProgress } from '@/components/tracker/BookingProgress';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getGoogleMapsSearchUrl } from '@/lib/providerMaps';

interface JobExecutionCardProps {
  job: Booking;
  category?: ServiceCategory;
  onStartTravel: (bookingId: string) => Promise<void>;
  onMarkArrived: (bookingId: string) => Promise<void>;
  onVerifyOtp: (bookingId: string, otp: string) => Promise<void>;
  onUpdateProgress: (bookingId: string, progressNote: string) => Promise<boolean>;
  onComplete: (
    bookingId: string,
    sparePartsCost: number,
    sparePartsNote: string
  ) => Promise<void>;
  busy: boolean;
}

export function JobExecutionCard({
  job,
  category,
  onStartTravel,
  onMarkArrived,
  onVerifyOtp,
  onUpdateProgress,
  onComplete,
  busy,
}: JobExecutionCardProps) {
  const [otpInput, setOtpInput] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [addressCopyFeedback, setAddressCopyFeedback] = useState('');
  const addressFeedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [partsCost, setPartsCost] = useState(
    job.pricing.sparePartsCost ? String(job.pricing.sparePartsCost) : ''
  );
  const [partsNote, setPartsNote] = useState(job.pricing.sparePartsNote || '');

  const parsedParts = Math.max(0, Math.round(Number(partsCost) || 0));
  const projectedTotal =
    job.pricing.standardServiceCharge + parsedParts + job.pricing.platformFee;
  const serviceAddress = typeof job.address === 'string' ? job.address.trim() : '';
  const mapsUrl = getGoogleMapsSearchUrl(serviceAddress);
  const latestProgress = [...job.timeline]
    .reverse()
    .find((event) => event.status === 'IN_PROGRESS');

  useEffect(
    () => () => {
      if (addressFeedbackTimer.current) {
        clearTimeout(addressFeedbackTimer.current);
      }
    },
    []
  );

  const showAddressCopyFeedback = (message: string) => {
    if (addressFeedbackTimer.current) {
      clearTimeout(addressFeedbackTimer.current);
    }
    setAddressCopyFeedback(message);
    addressFeedbackTimer.current = setTimeout(() => {
      setAddressCopyFeedback('');
      addressFeedbackTimer.current = null;
    }, 3000);
  };

  const copyServiceAddress = async () => {
    try {
      await navigator.clipboard.writeText(serviceAddress);
      showAddressCopyFeedback('Service address copied.');
    } catch {
      showAddressCopyFeedback('Could not copy the address. Please copy it manually.');
    }
  };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-xs font-bold text-[#2563EB] tabular-nums">
              {job.id}
            </span>
            <Badge
              variant={
                job.status === 'IN_PROGRESS'
                  ? 'emerald'
                  : job.status === 'ON_THE_WAY'
                  ? 'blue'
                  : 'amber'
              }
            >
              {job.status.replaceAll('_', ' ')}
            </Badge>
            <span className="text-xs font-medium text-slate-500">
              {category?.name ?? 'Service'} · {formatAppointmentLabel(job)}
            </span>
          </div>
          <h3 className="mt-1.5 font-heading text-lg font-bold text-slate-900">
            {job.problemSummary}
          </h3>
          <div className="mt-1">
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>{job.customerName || 'Customer name unavailable'} · {serviceAddress || 'Address unavailable'}</span>
              {mapsUrl && (
                <>
                  <button
                    type="button"
                    aria-label="Copy service address"
                    onClick={() => void copyServiceAddress()}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open customer address in Google Maps"
                    className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open in Maps</span>
                  </a>
                </>
              )}
            </p>
            {addressCopyFeedback && (
              <p role="status" aria-live="polite" className="mt-1 text-xs text-slate-600">
                {addressCopyFeedback}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/bookings/${job.id}`}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <span>View full appointment details</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="border-b border-[#E2E8F0] py-4">
        <BookingProgress status={job.status} />
      </div>

      {/* Step A: Assigned -> On the Way */}
      {job.status === 'ASSIGNED' && (
        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Ready to travel?
            </p>
            <p className="text-xs text-slate-600">
              Starts live radar tracking on the customer&apos;s booking screen.
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={busy}
            onClick={() => onStartTravel(job.id)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-xs hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            <Navigation className="h-4 w-4" />
            <span>{busy ? 'Starting...' : 'Start Travelling'}</span>
          </motion.button>
        </div>
      )}

      {/* Step B: On the Way -> Verify 4-digit Safety OTP */}
      {job.status === 'ON_THE_WAY' && (
        <>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {job.arrivedAt ? 'Arrival recorded' : 'At the customer location?'}
            </p>
            <p className="text-xs text-slate-600">
              {job.arrivedAt
                ? `Arrived ${formatArrivalTime(job.arrivedAt)}`
                : 'Record your arrival before starting the repair.'}
            </p>
          </div>
          {!job.arrivedAt && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={busy}
              onClick={() => void onMarkArrived(job.id)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-xs hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MapPin className="h-4 w-4" />
              <span>{busy ? 'Recording arrival...' : 'Mark Arrived'}</span>
            </motion.button>
          )}
        </div>
        {job.arrivedAt ? <form
          onSubmit={(e) => {
            e.preventDefault();
            void onVerifyOtp(job.id, otpInput);
          }}
          className="mt-4 space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4.5 w-4.5 text-[#2563EB]" />
              <p className="text-sm font-bold text-slate-900">
                Enter Customer&apos;s 4-Digit Safety Start OTP
              </p>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Demo tip: View OTP on{' '}
              <Link
                href={`/bookings/${job.id}`}
                className="font-semibold text-[#2563EB] underline"
              >
                {job.id} tracker
              </Link>
            </span>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Input
              value={otpInput}
              onChange={(e) =>
                setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              placeholder="4-digit OTP (e.g. 4829)"
              maxLength={4}
              inputMode="numeric"
              aria-label="4-digit Safety Start OTP"
              className="font-heading text-base font-bold tracking-[0.25em] tabular-nums sm:max-w-52"
              required
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              disabled={busy || otpInput.length !== 4}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{busy ? 'Starting repair...' : 'Start Repair'}</span>
            </motion.button>
          </div>
        </form> : (
          <p role="status" className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            Mark your arrival to unlock Start Repair.
          </p>
        )}
        </>
      )}

      {/* Step C: In Progress -> Spare Parts & Complete */}
      {job.status === 'IN_PROGRESS' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void onComplete(job.id, parsedParts, partsNote);
          }}
          className="mt-4 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <Wrench className="h-4 w-4 text-[#10B981]" />
              <span>Repair in Progress</span>
            </div>
            <Badge variant="emerald">Inspection Fee Waived</Badge>
          </div>
          {job.repairStartedAt && (
            <p className="text-xs text-emerald-800">
              Started {formatArrivalTime(job.repairStartedAt)}
            </p>
          )}

          <div className="rounded-xl border border-emerald-200 bg-white/70 p-3">
            <p className="text-xs font-semibold text-slate-700">Latest repair progress</p>
            <p className="mt-1 text-sm text-slate-800">
              {latestProgress?.note || 'No progress update recorded yet.'}
            </p>
            {latestProgress?.timestamp && (
              <p className="mt-1 text-[11px] text-slate-500">
                Updated {formatArrivalTime(latestProgress.timestamp)}
              </p>
            )}
          </div>

          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (await onUpdateProgress(job.id, progressNote)) setProgressNote('');
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <Input
              value={progressNote}
              onChange={(event) => setProgressNote(event.target.value.slice(0, 250))}
              placeholder="Describe the repair progress"
              aria-label="Repair progress update"
              maxLength={250}
              required
              disabled={busy}
              className="flex-1"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              disabled={busy || !progressNote.trim()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>{busy ? 'Saving...' : 'Update Progress'}</span>
            </motion.button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Optional Spare Parts Cost (₹)
              </label>
              <Input
                type="number"
                min={0}
                value={partsCost}
                onChange={(e) => setPartsCost(e.target.value)}
                placeholder="0"
                aria-label="Spare parts cost"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Spare Parts Item Note
              </label>
              <Input
                value={partsNote}
                onChange={(e) => setPartsNote(e.target.value)}
                placeholder="e.g., Capacitor 45mfd / Brass valve"
                aria-label="Spare parts note"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-200/70 pt-3">
            <div className="text-xs text-slate-600">
              <span>Standard Labor ₹{job.pricing.standardServiceCharge}</span>
              <span> + Parts ₹{parsedParts}</span>
              <span> + Platform ₹{job.pricing.platformFee} = </span>
              <strong className="font-heading text-base text-slate-900">
                <AnimatedNumber value={projectedTotal} prefix="₹" />
              </strong>
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              disabled={busy}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#10B981] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#059669] disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{busy ? 'Finalizing...' : 'Mark Completed'}</span>
            </motion.button>
          </div>
        </form>
      )}
    </Card>
  );
}

function formatArrivalTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'time unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatAppointmentLabel(job: Booking): string {
  const dateIsValid = typeof job.scheduledDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(job.scheduledDate);
  if (!dateIsValid || !job.scheduledDate) {
    return job.scheduledSlot || 'Appointment time unavailable';
  }

  const [year, month, day] = job.scheduledDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return job.scheduledSlot || 'Appointment time unavailable';
  }
  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  const validTime = (value?: string) =>
    typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  if (!validTime(job.scheduledStartTime)) {
    return job.scheduledSlot || dateLabel;
  }

  const formatTime = (value: string) => {
    const [hour, minute] = value.split(':').map(Number);
    return new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(2000, 0, 1, hour, minute));
  };
  const timeLabel = validTime(job.scheduledEndTime)
    ? formatTime(job.scheduledStartTime!) + ' – ' + formatTime(job.scheduledEndTime!)
    : formatTime(job.scheduledStartTime!);
  return dateLabel + ' · ' + timeLabel;
}
