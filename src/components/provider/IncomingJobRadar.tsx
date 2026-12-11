'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Radio,
  X,
} from 'lucide-react';
import { Booking, ServiceCategory } from '@/lib/types';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface IncomingJobRadarProps {
  incomingBookings: Booking[];
  categories: ServiceCategory[];
  isOnline: boolean;
  onAccept: (bookingId: string) => Promise<void>;
  onDecline: (bookingId: string, reason?: string) => Promise<boolean>;
  busyId: string | null;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25 },
  },
};

export function IncomingJobRadar({
  incomingBookings,
  categories,
  isOnline,
  onAccept,
  onDecline,
  busyId,
}: IncomingJobRadarProps) {
  const [copyFeedback, setCopyFeedback] = useState<Record<string, string>>({});
  const [declineBooking, setDeclineBooking] = useState<Booking | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [declineSubmitting, setDeclineSubmitting] = useState(false);
  const feedbackTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(
    () => () => {
      feedbackTimers.current.forEach((timer) => clearTimeout(timer));
      feedbackTimers.current.clear();
    },
    []
  );

  const copyBookingId = async (bookingId: string) => {
    const showFeedback = (message: string) => {
      const previousTimer = feedbackTimers.current.get(bookingId);
      if (previousTimer) clearTimeout(previousTimer);

      setCopyFeedback((current) => ({ ...current, [bookingId]: message }));
      const timer = setTimeout(() => {
        setCopyFeedback((current) => {
          const next = { ...current };
          delete next[bookingId];
          return next;
        });
        feedbackTimers.current.delete(bookingId);
      }, 3000);
      feedbackTimers.current.set(bookingId, timer);
    };

    try {
      await navigator.clipboard.writeText(bookingId);
      showFeedback('Booking ID copied.');
    } catch {
      showFeedback('Could not copy the booking ID. Please copy it manually.');
    }
  };

  const closeDeclineDialog = () => {
    if (declineSubmitting) return;
    setDeclineBooking(null);
    setDeclineReason('');
  };

  const confirmDecline = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!declineBooking || declineSubmitting || busyId) return;

    setDeclineSubmitting(true);
    try {
      const declined = await onDecline(declineBooking.id, declineReason.trim());
      if (declined) {
        setDeclineBooking(null);
        setDeclineReason('');
      }
    } finally {
      setDeclineSubmitting(false);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Radio
            className={`h-4.5 w-4.5 ${
              isOnline ? 'animate-pulse text-[#10B981]' : 'text-slate-400'
            }`}
          />
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Incoming Requests
          </h2>
          <Badge variant="amber" className="tabular-nums">
            {incomingBookings.length} pending
          </Badge>
        </div>
        <span className="text-xs text-slate-500">
          {isOnline ? 'Accepting incoming requests' : 'Go online to accept requests'}
        </span>
      </div>

      {incomingBookings.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="font-heading text-sm font-bold text-slate-800">
            No incoming requests assigned to this provider
          </p>
          <p className="mt-1 text-xs text-slate-500">
            New requests assigned to this profile will appear here.
          </p>
        </Card>
      ) : (
        <motion.div
          key={incomingBookings.map((b) => b.id).join(',')}
          variants={listVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-4 md:grid-cols-2"
        >
          {incomingBookings.map((job) => {
            const cat = categories.find((c) => c.id === job.categoryId);
            const busy = busyId === job.id;

            return (
              <motion.div key={job.id} variants={cardVariants}>
                <Card className="border-amber-200/80 bg-linear-to-br from-amber-50/35 via-white to-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {job.id && (
                          <>
                            <span className="font-heading text-xs font-bold text-[#2563EB] tabular-nums">
                              {job.id}
                            </span>
                            <button
                              type="button"
                              aria-label="Copy booking ID"
                              onClick={() => void copyBookingId(job.id)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                        <Badge variant="amber">{cat?.name ?? 'Repair'}</Badge>
                        <Badge variant="slate">{job.status}</Badge>
                      </div>
                      {job.id && copyFeedback[job.id] && (
                        <p role="status" aria-live="polite" className="mt-1 text-xs text-slate-600">
                          {copyFeedback[job.id]}
                        </p>
                      )}
                      <h3 className="mt-1.5 font-heading text-base font-bold text-slate-900">
                        {job.problemSummary}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-medium text-slate-500">
                        Booking amount
                      </p>
                      <p className="font-heading text-lg font-extrabold text-slate-900">
                        <AnimatedNumber
                          value={job.pricing.totalAmount}
                          prefix="INR "
                        />
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 border-t border-amber-100 pt-3 text-xs text-slate-600">
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="font-semibold text-slate-800">Customer:</span>
                      <span>{job.customerName}</span>
                    </p>
                    <p className="flex flex-wrap items-start gap-x-1.5 gap-y-1">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                      <span className="break-words text-slate-700">{job.address}</span>
                      {job.address.trim() && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open in Google Maps"
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-semibold text-[#2563EB] transition-colors hover:bg-blue-50 hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                        >
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          <span>Open in Google Maps</span>
                        </a>
                      )}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>Service date and time:</span>
                      <span className="font-semibold text-slate-800">{job.scheduledSlot || 'Not provided'}</span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="font-semibold text-slate-800">Request created:</span>
                      <span>{formatCreatedAt(job.createdAt)}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Contact details are hidden because provider identity authorization is not available.
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={!isOnline || busy}
                      onClick={() => onAccept(job.id)}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      <span>{busy ? 'Accepting...' : 'Accept Booking'}</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={busy || Boolean(busyId)}
                      onClick={() => {
                        setDeclineBooking(job);
                        setDeclineReason('');
                      }}
                      className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                      <span>Decline Booking</span>
                    </motion.button>

                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <Dialog
        open={Boolean(declineBooking)}
        onClose={closeDeclineDialog}
        title="Decline this booking?"
        subtitle={declineBooking ? `${declineBooking.id} · ${declineBooking.customerName}` : undefined}
      >
        <form onSubmit={confirmDecline} className="space-y-4">
          <p className="text-sm leading-5 text-slate-600">
            This request will be marked as declined and removed from your incoming requests.
          </p>
          <div>
            <label htmlFor="decline-reason" className="mb-1.5 block text-sm font-medium text-slate-700">
              Reason <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <Input
              id="decline-reason"
              value={declineReason}
              onChange={(event) => setDeclineReason(event.target.value)}
              maxLength={250}
              placeholder="For example, unavailable at the requested time"
              disabled={declineSubmitting}
            />
            <p className="mt-1 text-right text-xs text-slate-500">
              {declineReason.length}/250
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeDeclineDialog}
              disabled={declineSubmitting}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E2E8F0] px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Keep Booking
            </button>
            <button
              type="submit"
              disabled={declineSubmitting || Boolean(busyId) || declineReason.length > 250}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X className="h-4 w-4" />
              {declineSubmitting ? 'Declining...' : 'Confirm Decline'}
            </button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Time unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date) + ' UTC';
}
