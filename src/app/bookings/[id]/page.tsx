'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  Check,
  Copy,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';
import { useLiveSync } from '@/hooks/useLiveSync';
import { BookingProgress } from '@/components/tracker/BookingProgress';
import { SafetyOtpCard } from '@/components/tracker/SafetyOtpCard';
import { DigitalReceipt } from '@/components/tracker/DigitalReceipt';
import { RadarAvatar } from '@/components/shared/RadarAvatar';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatRelativeTime } from '@/lib/utils';

export default function BookingTrackerPage() {
  const params = useParams<{ id: string }>();
  const bookingId = params?.id;
  const { snapshot, loading } = useLiveSync();
  const [copyStatus, setCopyStatus] = useState<'copied' | 'error' | null>(null);

  const copyBookingId = async (id: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable');
      }
      await navigator.clipboard.writeText(id);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }

    window.setTimeout(() => setCopyStatus(null), 2200);
  };

  const booking = snapshot?.bookings.find((b) => b.id === bookingId);
  const technician = snapshot?.technicians.find(
    (t) => t.id === booking?.technicianId
  );
  const category = snapshot?.categories.find(
    (c) => c.id === booking?.categoryId
  );

  if (loading && !snapshot) {
    return (
      <div className="space-y-4">
        <div className="h-48 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  if (!booking) {
    return (
      <Card className="p-8 text-center">
        <h1 className="font-heading text-xl font-bold text-slate-900">
          Booking Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          We couldn&apos;t locate booking {bookingId}.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discovery
        </Link>
      </Card>
    );
  }

  const isOnTheWay = booking.status === 'ON_THE_WAY';

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          All Services
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="font-heading text-sm font-bold text-slate-900 tabular-nums">
            Booking #{booking.id}
          </span>
          <button
            type="button"
            onClick={() => void copyBookingId(booking.id)}
            aria-label={`Copy booking ID ${booking.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          >
            {copyStatus === 'copied' ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span aria-live="polite">
              {copyStatus === 'copied' ? 'Copied!' : 'Copy'}
            </span>
          </button>
          {copyStatus === 'error' && (
            <span role="status" aria-live="polite" className="text-xs text-red-600">
              Copy failed. Try again.
            </span>
          )}
          <Badge
            variant={
              booking.status === 'COMPLETED'
                ? 'emerald'
                : booking.status === 'DECLINED'
                ? 'red'
                : booking.status === 'ON_THE_WAY'
                ? 'blue'
                : 'amber'
            }
          >
            {booking.status.replaceAll('_', ' ')}
          </Badge>
        </div>
      </div>

      {/* 4-Step Animated Progress Tracker */}
      <Card className="p-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {category?.name ?? 'Service'} Request
            </p>
            <h1 className="mt-1 font-heading text-xl font-extrabold text-slate-900 sm:text-2xl">
              {booking.problemSummary}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
            <CalendarClock className="h-4 w-4 text-[#2563EB]" />
            <span>{booking.scheduledSlot}</span>
          </div>
        </div>

        <BookingProgress status={booking.status} />

        {/* Assigned Technician Card with Live Radar Pulse when ON_THE_WAY */}
        {technician && (
          <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <RadarAvatar
                initials={technician.avatarInitials}
                accentColor={technician.accentColor}
                isPulsing={isOnTheWay}
                size="lg"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-base font-bold text-slate-900">
                    {technician.name}
                  </h2>
                  <Badge variant="emerald">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    KYC Verified
                  </Badge>
                  {isOnTheWay && (
                    <Badge variant="blue" className="animate-pulse">
                      Live Radar • En Route
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {technician.specialty}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {technician.rating.toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#2563EB]" />
                    <AnimatedNumber
                      value={booking.distanceKm}
                      decimals={1}
                      suffix=" km away"
                    />
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {technician.phone}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-slate-500">Service Address</p>
              <p className="mt-0.5 text-xs font-semibold text-slate-800">
                {booking.address}
              </p>
              {booking.landmark && (
                <p className="text-[11px] text-slate-500">
                  Landmark: {booking.landmark}
                </p>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Safety OTP + Itemized Receipt */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <SafetyOtpCard
            otp={booking.safetyOtp}
            verified={booking.otpVerified}
          />

          {/* Live Activity Timeline */}
          <Card className="p-5">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-slate-500">
              Live Status Timeline
            </h3>
            <ul className="mt-4 space-y-3.5">
              {[...booking.timeline].reverse().map((event, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      idx === 0 ? 'bg-[#2563EB]' : 'bg-slate-300'
                    }`}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">
                      {event.note}
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {formatRelativeTime(event.timestamp)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <DigitalReceipt booking={booking} category={category} />
      </div>
    </div>
  );
}
