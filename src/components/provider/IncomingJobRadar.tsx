'use client';

import { motion } from 'framer-motion';
import {
  CalendarClock,
  Check,
  MapPin,
  Phone,
  Radio,
  X,
} from 'lucide-react';
import { Booking, ServiceCategory } from '@/lib/types';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface IncomingJobRadarProps {
  incomingBookings: Booking[];
  categories: ServiceCategory[];
  isOnline: boolean;
  onAccept: (bookingId: string) => Promise<void>;
  onDecline: (bookingId: string) => Promise<void>;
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
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio
            className={`h-4.5 w-4.5 ${
              isOnline ? 'animate-pulse text-[#10B981]' : 'text-slate-400'
            }`}
          />
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Incoming Job Radar
          </h2>
          <Badge variant="amber" className="tabular-nums">
            {incomingBookings.length} pending
          </Badge>
        </div>
        <span className="text-xs text-slate-500">
          {isOnline ? 'Listening for nearby requests' : 'Go online to accept jobs'}
        </span>
      </div>

      {incomingBookings.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="font-heading text-sm font-bold text-slate-800">
            No new job requests right now
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Book a service from the Customer view to see it appear live on your
            radar.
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
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-xs font-bold text-[#2563EB] tabular-nums">
                          {job.id}
                        </span>
                        <Badge variant="amber">{cat?.name ?? 'Repair'}</Badge>
                      </div>
                      <h3 className="mt-1.5 font-heading text-base font-bold text-slate-900">
                        {job.problemSummary}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-medium text-slate-500">
                        Inspection
                      </p>
                      <p className="font-heading text-lg font-extrabold text-slate-900">
                        <AnimatedNumber
                          value={job.pricing.baseInspectionFee}
                          prefix="₹"
                        />
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#2563EB]" />
                      <span className="font-semibold text-slate-800">
                        <AnimatedNumber
                          value={job.distanceKm}
                          decimals={1}
                          suffix=" km away"
                        />
                      </span>
                      <span className="truncate text-slate-500">
                        • {job.address}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                      <span>Slot: {job.scheduledSlot}</span>
                      <span>• Customer: {job.customerName}</span>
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
                      <span>{busy ? 'Updating...' : 'Accept Job'}</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={busy}
                      onClick={() => onDecline(job.id)}
                      className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                      <span>Decline</span>
                    </motion.button>
                    {job.customerPhone.trim() && (
                      <a
                        href={`tel:${job.customerPhone}`}
                        aria-label={`Call customer ${job.customerName}`}
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        <span>Call</span>
                      </a>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </section>
  );
}
