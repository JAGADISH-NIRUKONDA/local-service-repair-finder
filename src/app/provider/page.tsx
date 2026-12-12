
'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  Clock3,
  IndianRupee,
  Star,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useLiveSync } from '@/hooks/useLiveSync';
import { IncomingJobRadar } from '@/components/provider/IncomingJobRadar';
import { JobExecutionCard } from '@/components/provider/JobExecutionCard';
import { ProviderWelcomeGreeting } from '@/components/provider/ProviderWelcomeGreeting';
import { ProviderProfileSummary } from '@/components/provider/ProviderProfileSummary';
import { ProviderJobStatistics } from '@/components/provider/ProviderJobStatistics';
import { ProviderEarningsSummary } from '@/components/provider/ProviderEarningsSummary';
import { ProviderPerformanceSummary } from '@/components/provider/ProviderPerformanceSummary';
import { ProviderAvailabilityManagement } from '@/components/provider/ProviderAvailabilityManagement';
import { ProviderWorkingHours } from '@/components/provider/ProviderWorkingHours';
import { ProviderHolidayManagement } from '@/components/provider/ProviderHolidayManagement';
import { ProviderServiceAreaManagement } from '@/components/provider/ProviderServiceAreaManagement';
import { ProviderDailyJobCapacity } from '@/components/provider/ProviderDailyJobCapacity';
import { ProviderDailyJobSchedule } from '@/components/provider/ProviderDailyJobSchedule';
import type { ProviderRescheduleSlot } from '@/lib/providerRescheduling';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { parseProviderTechnician } from '@/lib/providerProfile';
import { getProviderActiveJobs } from '@/lib/providerActiveJobs';
import { getProviderIncomingRequests } from '@/lib/providerIncomingRequests';

export default function TechnicianDashboardPage() {
  const {
    snapshot,
    snapshotError,
    loading,
    activeTechnicianId,
    setActiveTechnicianId,
    refresh,
    updateTechnicianAvailability,
    updateTechnicianWorkingHours,
    updateTechnicianHolidays,
    updateTechnicianServiceAreas,
    updateTechnicianJobCapacity,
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

  const technicians = Array.isArray(snapshot?.technicians)
    ? snapshot.technicians.flatMap((record) => {
        const technician = parseProviderTechnician(record);
        return technician ? [technician] : [];
      })
    : [];

  const approvedTechs = technicians.filter(
    (technician) => technician.kycStatus === 'APPROVED'
  );

  const currentTech =
    approvedTechs.find((technician) => technician.id === activeTechnicianId) ??
    approvedTechs[0];

  const bookings = Array.isArray(snapshot?.bookings)
    ? snapshot.bookings
    : [];

  const categories = Array.isArray(snapshot?.categories)
    ? snapshot.categories
    : [];

  const incomingJobs = currentTech
    ? getProviderIncomingRequests(bookings, currentTech.id)
    : [];

  const providerBookings = currentTech
    ? bookings.filter(
        (booking) => booking.technicianId === currentTech.id
      )
    : [];

  const activeExecutionJobs = currentTech
    ? getProviderActiveJobs(bookings, currentTech.id)
    : [];

  const completedJobs = providerBookings.filter(
    (booking) => booking.status === 'COMPLETED'
  );

  if (!currentTech) {
    return (
      <Card className="p-8 text-center">
        <p className="font-heading text-lg font-bold text-slate-900">
          {snapshot
            ? 'No approved provider profile is available.'
            : 'Provider profile could not be loaded.'}
        </p>

        {!snapshot && (
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-3 text-sm font-semibold text-[#2563EB] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          >
            Try again
          </button>
        )}
      </Card>
    );
  }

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

  const handleDecline = async (
    bookingId: string,
    reason?: string
  ): Promise<boolean> => {
    setBusyJobId(bookingId);

    try {
      await updateBookingAction(bookingId, {
        action: 'DECLINE',
        technicianId: currentTech.id,
        declineReason: reason,
      });

      notify({
        title: `Declined ${bookingId}`,
        description: reason
          ? 'The booking was declined with your reason.'
          : 'Booking status updated.',
        variant: 'success',
      });

      return true;
    } catch (err) {
      notify({
        title: 'Could not decline job',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });

      return false;
    } finally {
      setBusyJobId(null);
    }
  };

  const handleRequestReschedule = async (
    bookingId: string,
    providerId: string,
    slot: ProviderRescheduleSlot
  ): Promise<boolean> => {
    setBusyJobId(bookingId);

    try {
      await updateBookingAction(bookingId, {
        action: 'REQUEST_RESCHEDULE',
        technicianId: providerId,
        rescheduleDate: slot.scheduledDate,
        rescheduleStartTime: slot.scheduledStartTime,
        rescheduleEndTime: slot.scheduledEndTime,
      });

      notify({
        title: 'Rescheduling request sent',
        description:
          'The appointment remains unchanged while the customer reviews the new time.',
        variant: 'success',
      });

      return true;
    } catch (err) {
      notify({
        title: 'Could not request a new time',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });

      return false;
    } finally {
      setBusyJobId(null);
    }
  };

  const handleStartTravel = async (bookingId: string) => {
    setBusyJobId(bookingId);

    try {
      await updateBookingAction(bookingId, {
        action: 'ON_THE_WAY',
        technicianId: currentTech.id,
      });

      notify({
        title: 'Travel started',
        description: 'The booking is now marked as on the way.',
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

  const handleMarkArrived = async (bookingId: string) => {
    setBusyJobId(bookingId);

    try {
      await updateBookingAction(bookingId, {
        action: 'ARRIVE',
        technicianId: currentTech.id,
      });

      notify({
        title: 'Arrival recorded',
        description: 'The booking now shows your arrival time.',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Could not record arrival',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setBusyJobId(null);
    }
  };

  const handleVerifyOtp = async (
    bookingId: string,
    otp: string
  ) => {
    setBusyJobId(bookingId);

    try {
      await updateBookingAction(bookingId, {
        action: 'VERIFY_OTP',
        otp,
        technicianId: currentTech.id,
      });

      notify({
        title: 'Repair started',
        description: 'Safety OTP verified • Base inspection fee waived.',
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

  const handleUpdateProgress = async (
    bookingId: string,
    progressNote: string
  ): Promise<boolean> => {
    setBusyJobId(bookingId);

    try {
      await updateBookingAction(bookingId, {
        action: 'UPDATE_PROGRESS',
        technicianId: currentTech.id,
        progressNote,
      });

      notify({
        title: 'Progress updated',
        description: 'The latest repair progress has been recorded.',
        variant: 'success',
      });

      return true;
    } catch (err) {
      notify({
        title: 'Could not update progress',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });

      return false;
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
      <section
        id="provider-overview"
        aria-label="Provider dashboard overview"
        className="scroll-mt-6 space-y-5"
      >
        <ProviderWelcomeGreeting providerName={currentTech.name} />

        <nav
          aria-label="Provider dashboard sections"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        >
          {[
            ['Overview', '#provider-overview'],
            ['Requests', '#provider-requests'],
            ['Active jobs', '#provider-active-jobs'],
            ['Completed', '#provider-completed-jobs'],
            ['Earnings & payments', '#provider-earnings'],
            ['Reviews', '#provider-reviews'],
            ['Availability', '#provider-availability'],
            ['Notifications', '#provider-notifications'],
            ['Profile', '#provider-profile'],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="shrink-0 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <OverviewCard
            label="Total bookings"
            value={providerBookings.length}
            detail="Assigned to this provider"
            Icon={BriefcaseBusiness}
          />

          <OverviewCard
            label="Pending requests"
            value={incomingJobs.length}
            detail="Awaiting a response"
            Icon={Clock3}
          />

          <OverviewCard
            label="Accepted jobs"
            value={activeExecutionJobs.length}
            detail="In progress or en route"
            Icon={CalendarClock}
          />

          <OverviewCard
            label="Completed jobs"
            value={completedJobs.length}
            detail="Provider booking history"
            Icon={CheckCircle2}
          />

          <OverviewCard
            label="Weekly earnings"
            value={`₹${currentTech.weeklyEarnings.toLocaleString('en-IN')}`}
            detail="Recorded on provider profile"
            Icon={IndianRupee}
          />

          <OverviewCard
            label="Average rating"
            value={`${currentTech.rating.toFixed(1)} / 5`}
            detail="Stored provider rating"
            Icon={Star}
          />
        </div>
      </section>

      <div id="provider-profile" className="scroll-mt-6">
        <ProviderProfileSummary
          technician={currentTech}
          categories={categories}
        >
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
              className="h-9 max-w-48 rounded-xl border border-[#E2E8F0] bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-[#2563EB] focus:outline-none"
            >
              {approvedTechs.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name || 'Unnamed provider'}
                </option>
              ))}
            </select>
          </div>
        </ProviderProfileSummary>
      </div>

      <div id="provider-availability" className="scroll-mt-6 space-y-8">
        <ProviderAvailabilityManagement
          key={currentTech.id}
          technician={currentTech}
          onSave={updateTechnicianAvailability}
        />

        <ProviderWorkingHours
          key={`working-hours-${currentTech.id}`}
          technician={currentTech}
          onSave={updateTechnicianWorkingHours}
        />

        <ProviderHolidayManagement
          key={`holidays-${currentTech.id}`}
          technician={currentTech}
          onSave={updateTechnicianHolidays}
        />

        <ProviderServiceAreaManagement
          key={`service-areas-${currentTech.id}`}
          technician={currentTech}
          onSave={updateTechnicianServiceAreas}
        />

        <ProviderDailyJobCapacity
          key={`capacity-${currentTech.id}`}
          technician={currentTech}
          bookings={bookings}
          onSave={updateTechnicianJobCapacity}
        />
      </div>

      <ProviderJobStatistics
        bookings={bookings}
        providerId={currentTech.id}
      />

      <ProviderDailyJobSchedule
        bookings={bookings}
        categories={categories}
        providerId={currentTech.id}
        technician={currentTech}
        loading={loading}
        error={snapshotError}
        busyId={busyJobId}
        onRequestReschedule={handleRequestReschedule}
      />

      <div id="provider-earnings" className="scroll-mt-6">
        <ProviderEarningsSummary
          bookings={bookings}
          providerId={currentTech.id}
        />
      </div>

      <div id="provider-reviews" className="scroll-mt-6">
        <ProviderPerformanceSummary
          bookings={bookings}
          technician={currentTech}
        />
      </div>

      {/* Incoming Job Radar */}
      <IncomingJobRadar
        key={`incoming-requests-${currentTech.id}`}
        incomingBookings={incomingJobs}
        providerId={currentTech.id}
        categories={categories}
        isOnline={currentTech.isOnline}
        onAccept={handleAccept}
        onDecline={handleDecline}
        busyId={busyJobId}
      />

      {/* Provider Active Job Details, Execution & Billing */}
      <section
        id="provider-active-jobs"
        aria-labelledby="provider-active-jobs-title"
        className="scroll-mt-6 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Wrench className="h-4.5 w-4.5 text-[#2563EB]" />

          <h2 className="font-heading text-lg font-bold text-slate-900">
            <span id="provider-active-jobs-title">
              Active Job Details & Execution
            </span>
          </h2>

          <Badge variant="blue" className="tabular-nums">
            {activeExecutionJobs.length} active
          </Badge>
        </div>

        {snapshotError && (
          <p
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            Job refresh failed: {snapshotError}. Displayed job details may be
            out of date.
          </p>
        )}

        {activeExecutionJobs.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No active jobs
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Jobs assigned to you will appear here with their appointment
              details and current workflow stage.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {activeExecutionJobs.map((job) => (
              <JobExecutionCard
                key={job.id}
                job={job}
                category={categories.find(
                  (category) => category.id === job.categoryId
                )}
                onStartTravel={handleStartTravel}
                onMarkArrived={handleMarkArrived}
                onVerifyOtp={handleVerifyOtp}
                onUpdateProgress={handleUpdateProgress}
                onComplete={handleComplete}
                busy={busyJobId === job.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* Completed Job History */}
      <section
        id="provider-completed-jobs"
        aria-labelledby="provider-completed-jobs-title"
        className="scroll-mt-6 space-y-3"
      >
        <h2
          id="provider-completed-jobs-title"
          className="font-heading text-base font-bold text-slate-900"
        >
          Completed Jobs
        </h2>

        {completedJobs.length === 0 ? (
          <Card className="p-5 text-sm text-slate-500">
            No completed jobs for this provider yet.
          </Card>
        ) : (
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

                    <p className="text-xs text-slate-500">
                      {job.customerName}
                    </p>
                  </div>

                  <span className="font-heading text-base font-extrabold text-[#059669] tabular-nums">
                    ₹{job.pricing.totalAmount}
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function OverviewCard({
  label,
  value,
  detail,
  Icon,
}: {
  label: string;
  value: string | number;
  detail: string;
  Icon: LucideIcon;
}) {
  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">{label}</p>

        <Icon
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[#2563EB]"
        />
      </div>

      <p className="mt-3 break-words font-heading text-2xl font-extrabold text-slate-900 tabular-nums">
        {value}
      </p>

      <p className="mt-1 text-[11px] leading-4 text-slate-500">
        {detail}
      </p>
    </Card>
  );
}
