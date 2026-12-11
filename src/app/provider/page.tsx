'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, CheckCircle2, Wrench } from 'lucide-react';
import { useLiveSync } from '@/hooks/useLiveSync';
import { EarningsSummary } from '@/components/provider/EarningsSummary';
import { IncomingJobRadar } from '@/components/provider/IncomingJobRadar';
import { JobExecutionCard } from '@/components/provider/JobExecutionCard';
import { ProviderWelcomeGreeting } from '@/components/provider/ProviderWelcomeGreeting';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

export default function TechnicianDashboardPage() {
  const {
    snapshot,
    loading,
    activeTechnicianId,
    setActiveTechnicianId,
    toggleTechnicianOnline,
    updateBookingAction,
    notify,
  } = useLiveSync();

  const [busyJobId, setBusyJobId] = useState<string | null>(null);

  if (loading && !snapshot) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        <div className="h-48 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  const approvedTechs =
    snapshot?.technicians.filter((t) => t.kycStatus === 'APPROVED') ?? [];
  const currentTech =
    approvedTechs.find((t) => t.id === activeTechnicianId) ?? approvedTechs[0];

  const bookings = snapshot?.bookings ?? [];
  const categories = snapshot?.categories ?? [];

  // Show all pending BOOKED jobs on the live radar so any customer request can be picked up immediately
  const incomingJobs = bookings.filter((b) => b.status === 'BOOKED');

  // Show active jobs assigned to the current technician (or any active ASSIGNED/ON_THE_WAY/IN_PROGRESS job)
  const activeExecutionJobs = bookings.filter(
    (b) =>
      b.status === 'ASSIGNED' ||
      b.status === 'ON_THE_WAY' ||
      b.status === 'IN_PROGRESS'
  );

  const completedJobs = bookings.filter((b) => b.status === 'COMPLETED');

  if (!currentTech) {
    return (
      <Card className="p-8 text-center">
        <p className="font-heading text-lg font-bold text-slate-900">
          No approved technicians available
        </p>
      </Card>
    );
  }

  const handleToggleOnline = async (checked: boolean) => {
    try {
      await toggleTechnicianOnline(currentTech.id, checked);
      notify({
        title: checked ? 'You are now Online' : 'You are now Offline',
        description: checked
          ? 'Receiving incoming local repair requests.'
          : 'Paused incoming job dispatch.',
        variant: checked ? 'success' : 'default',
      });
    } catch (err) {
      notify({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Please try again',
        variant: 'error',
      });
    }
  };

  const handleAccept = async (bookingId: string) => {
    setBusyJobId(bookingId);
    try {
      await updateBookingAction(bookingId, {
        action: 'ACCEPT',
        technicianId: currentTech.id,
      });
      notify({
        title: `Accepted ${bookingId}`,
        description: 'Job moved to Active Execution below.',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Could not accept job',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setBusyJobId(null);
    }
  };

  const handleDecline = async (bookingId: string) => {
    setBusyJobId(bookingId);
    try {
      await updateBookingAction(bookingId, { action: 'DECLINE' });
      notify({
        title: `Declined ${bookingId}`,
        description: 'Booking status updated.',
      });
    } catch (err) {
      notify({
        title: 'Could not decline job',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setBusyJobId(null);
    }
  };

  const handleStartTravel = async (bookingId: string) => {
    setBusyJobId(bookingId);
    try {
      await updateBookingAction(bookingId, { action: 'ON_THE_WAY' });
      notify({
        title: 'En Route Activated',
        description: 'Live radar pulse is now active on customer tracker.',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setBusyJobId(null);
    }
  };

  const handleVerifyOtp = async (bookingId: string, otp: string) => {
    setBusyJobId(bookingId);
    try {
      await updateBookingAction(bookingId, { action: 'VERIFY_OTP', otp });
      notify({
        title: 'Safety OTP Verified',
        description: 'Repair started • Base inspection fee waived.',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'OTP Verification Failed',
        description: err instanceof Error ? err.message : 'Invalid OTP',
        variant: 'error',
      });
    } finally {
      setBusyJobId(null);
    }
  };

  const handleComplete = async (
    bookingId: string,
    sparePartsCost: number,
    sparePartsNote: string
  ) => {
    setBusyJobId(bookingId);
    try {
      await updateBookingAction(bookingId, {
        action: 'COMPLETE',
        sparePartsCost,
        sparePartsNote,
      });
      notify({
        title: `Job ${bookingId} Completed`,
        description: 'Itemized receipt finalized & earnings credited.',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Completion failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setBusyJobId(null);
    }
  };

  return (
    <div className="space-y-8">
      <ProviderWelcomeGreeting providerName={currentTech.name} />

      {/* Technician Profile & Online/Offline Header */}
      <Card className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-heading text-lg font-bold text-white shadow-sm"
              style={{ backgroundColor: currentTech.accentColor }}
            >
              {currentTech.avatarInitials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-xl font-extrabold text-slate-900">
                  {currentTech.name}
                </h1>
                <Badge variant="emerald">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  KYC Verified
                </Badge>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">
                {currentTech.specialty} • {currentTech.area}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Switch Technician Profile for Demo Convenience */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="tech-profile-select"
                className="text-xs font-semibold text-slate-500"
              >
                Acting as:
              </label>
              <select
                id="tech-profile-select"
                value={currentTech.id}
                onChange={(e) => setActiveTechnicianId(e.target.value)}
                className="h-9 rounded-xl border border-[#E2E8F0] bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-[#2563EB] focus:outline-none"
              >
                {approvedTechs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-slate-50 px-4 py-2.5">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {currentTech.isOnline ? 'Online' : 'Offline'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Live dispatch status
                </p>
              </div>
              <Switch
                checked={currentTech.isOnline}
                onCheckedChange={handleToggleOnline}
                ariaLabel="Toggle technician online availability"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Earnings & Rating Summary */}
      <EarningsSummary technician={currentTech} />

      {/* Incoming Job Radar */}
      <IncomingJobRadar
        incomingBookings={incomingJobs}
        categories={categories}
        isOnline={currentTech.isOnline}
        onAccept={handleAccept}
        onDecline={handleDecline}
        busyId={busyJobId}
      />

      {/* Active Job Execution & Billing */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Wrench className="h-4.5 w-4.5 text-[#2563EB]" />
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Active Job Execution & Billing
          </h2>
          <Badge variant="blue" className="tabular-nums">
            {activeExecutionJobs.length} active
          </Badge>
        </div>

        {activeExecutionJobs.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No active jobs in execution
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Accept an incoming request above to start navigation, OTP
              verification, and billing.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {activeExecutionJobs.map((job) => (
              <JobExecutionCard
                key={job.id}
                job={job}
                category={categories.find((c) => c.id === job.categoryId)}
                onStartTravel={handleStartTravel}
                onVerifyOtp={handleVerifyOtp}
                onComplete={handleComplete}
                busy={busyJobId === job.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* Completed Job History */}
      {completedJobs.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-base font-bold text-slate-900">
            Recently Completed Jobs
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {completedJobs.map((job) => (
              <Link key={job.id} href={`/bookings/${job.id}`}>
                <Card className="flex items-center justify-between p-4 transition-colors hover:border-emerald-300">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-xs font-bold text-slate-900 tabular-nums">
                        {job.id}
                      </span>
                      <Badge variant="emerald">
                        <CheckCircle2 className="h-3 w-3" />
                        Completed
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {job.problemSummary}
                    </p>
                    <p className="text-xs text-slate-500">{job.customerName}</p>
                  </div>
                  <span className="font-heading text-base font-extrabold text-[#059669] tabular-nums">
                    ₹{job.pricing.totalAmount}
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
