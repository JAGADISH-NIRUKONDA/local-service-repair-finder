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
import { getAvailableBookingSlots, type AvailableBookingSlot } from '@/lib/providerWorkingHours';
import { isDailyJobCapacityReached } from '@/lib/providerJobCapacity';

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
  const { createBooking, notify, snapshot } = useLiveSync();

  const [slots, setSlots] = useState<AvailableBookingSlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [problemSummary, setProblemSummary] = useState('');
  const [address, setAddress] = useState(
    'Flat 202, Maple Heights, 100 Feet Road, Indiranagar'
  );
  const [landmark, setLandmark] = useState('Opposite Metro Station Gate 2');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setProblemSummary((current) => current ||
        initialProblem.trim() ||
        (category ? `${category.sampleProblems[0]}` : 'General inspection')
      );
      const scheduleSlots = getAvailableBookingSlots(
        technician?.workingHours,
        new Date(),
        7,
        technician?.holidays
      );
      const availableSlots = scheduleSlots.filter((slot) =>
        !technician?.dailyJobCapacity ||
        !isDailyJobCapacityReached(
          snapshot?.bookings ?? [],
          technician.id,
          slot.date,
          technician.dailyJobCapacity
        )
      );
      setSlots(availableSlots);
      setSelectedSlotId((current) =>
        availableSlots.some((slot) => slot.id === current)
          ? current
          : availableSlots[0]?.id ?? ''
      );
    }
  }, [open, initialProblem, category, technician, snapshot?.bookings]);

  if (!technician || !category) return null;

  const platformFee = 29;
  const upfrontTotal = category.baseInspectionFee + platformFee;
  const selectedSlot = slots.find((slot) => slot.id === selectedSlotId);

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
    if (!selectedSlot) {
      notify({
        title: 'No booking times available',
        description: 'This provider has not configured an upcoming time within working hours.',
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
        scheduledSlot: selectedSlot.label,
        scheduledDate: selectedSlot.date,
        scheduledStartTime: selectedSlot.startTime,
        scheduledEndTime: selectedSlot.endTime,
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
          {slots.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
            {slots.map((slot) => {
              const active = selectedSlotId === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSelectedSlotId(slot.id)}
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
                  <span className="relative z-10">{slot.label}</span>
                </button>
              );
            })}
            </div>
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
              No upcoming slots fit this provider’s working hours or remaining daily capacity.
            </p>
          )}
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
          {technician.serviceAreas?.length ? (
            <p className="-mt-2 text-[11px] leading-4 text-slate-500">
              Include the configured PIN code, locality, or city (the most specific configured area) in the service address.
            </p>
          ) : null}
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
          disabled={submitting || !selectedSlot}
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
