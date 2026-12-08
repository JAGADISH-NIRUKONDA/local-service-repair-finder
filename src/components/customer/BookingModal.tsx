'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  CalendarClock,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ServiceCategory, Technician } from '@/lib/types';
import { useLiveSync } from '@/hooks/useLiveSync';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const TIME_SLOTS = [
  'Today 4–6 PM',
  'Today 6–8 PM',
  'Tomorrow 10–12 PM',
  'Tomorrow 2–4 PM',
];

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  technician: Technician | null;
  category: ServiceCategory | null;
  initialProblem: string;
}

export function BookingModal({
  open,
  onClose,
  technician,
  category,
  initialProblem,
}: BookingModalProps) {
  const router = useRouter();
  const { createBooking, notify } = useLiveSync();

  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [problemSummary, setProblemSummary] = useState('');
  const [address, setAddress] = useState(
    'Flat 202, Maple Heights, 100 Feet Road, Indiranagar'
  );
  const [landmark, setLandmark] = useState('Opposite Metro Station Gate 2');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setProblemSummary(
        initialProblem.trim() ||
          (category ? `${category.sampleProblems[0]}` : 'General inspection')
      );
      setSelectedSlot(TIME_SLOTS[0]);
    }
  }, [open, initialProblem, category]);

  if (!technician || !category) return null;

  const platformFee = 29;
  const upfrontTotal = category.baseInspectionFee + platformFee;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) {
      notify({
        title: 'Address required',
        description: 'Please enter your flat/house address.',
        variant: 'error',
      });
      return;
    }

    setSubmitting(true);
    try {
      const booking = await createBooking({
        categoryId: category.id,
        technicianId: technician.id,
        problemSummary,
        scheduledSlot: selectedSlot,
        address,
        landmark,
      });

      notify({
        title: `Booking ${booking.id} Confirmed`,
        description: `4-digit Safety Start OTP: ${booking.safetyOtp}`,
        variant: 'success',
      });

      onClose();
      router.push(`/bookings/${booking.id}`);
    } catch (err) {
      notify({
        title: 'Booking failed',
        description: err instanceof Error ? err.message : 'Please try again',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="2-Tap Instant Booking"
      subtitle={`With ${technician.name} • ${category.name}`}
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        {/* Provider Summary Strip */}
        <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-slate-50 p-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl font-heading text-xs font-bold text-white"
              style={{ backgroundColor: technician.accentColor }}
            >
              {technician.avatarInitials}
            </div>
            <div>
              <p className="flex items-center gap-1 text-sm font-bold text-slate-900">
                {technician.name}
                <BadgeCheck className="h-4 w-4 text-[#10B981]" />
              </p>
              <p className="text-xs text-slate-500">
                {technician.distanceKm} km away • ~{technician.etaMinutes} min ETA
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">Inspection</p>
            <p className="font-heading text-base font-bold text-slate-900">
              ₹{category.baseInspectionFee}
            </p>
          </div>
        </div>

        {/* Tap 1: Time Slot */}
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <CalendarClock className="h-3.5 w-3.5 text-[#2563EB]" />
            1. Select Arrival Slot
          </label>
          <div className="grid grid-cols-2 gap-2">
            {TIME_SLOTS.map((slot) => {
              const active = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={cn(
                    'relative rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer',
                    active
                      ? 'border-[#2563EB] text-[#2563EB]'
                      : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="bookingSlotPill"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-xl border-2 border-[#2563EB] bg-blue-50/50"
                    />
                  )}
                  <span className="relative z-10">{slot}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tap 2: Problem & Address */}
        <div className="space-y-3">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-[#2563EB]" />
            2. Issue & Service Address
          </label>
          <Input
            value={problemSummary}
            onChange={(e) => setProblemSummary(e.target.value)}
            placeholder="Brief issue description"
            aria-label="Issue description"
          />
          <Input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Flat / House No., Building, Street"
            aria-label="Service address"
            required
          />
          <Input
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder="Nearby landmark (optional)"
            aria-label="Nearby landmark"
          />
        </div>

        {/* Upfront Price Transparency */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Fixed Base Inspection Fee</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              ₹{category.baseInspectionFee}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
            <span>Safety OTP & Platform Guarantee</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              ₹{platformFee}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-emerald-200/80 pt-2">
            <span className="flex items-center gap-1 text-xs font-semibold text-[#059669]">
              <ShieldCheck className="h-4 w-4" />
              Inspection waived if repaired
            </span>
            <span className="font-heading text-base font-extrabold text-slate-900">
              <AnimatedNumber value={upfrontTotal} prefix="₹" />
            </span>
          </div>
        </div>

        <motion.button
          type="submit"
          whileTap={{ scale: 0.97 }}
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          <span>
            {submitting
              ? 'Generating Safety OTP...'
              : 'Confirm Booking & Generate Safety OTP'}
          </span>
        </motion.button>
      </form>
    </Dialog>
  );
}
