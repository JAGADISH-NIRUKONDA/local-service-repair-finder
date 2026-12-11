'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Wrench } from 'lucide-react';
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
  const approvedTechs = technicians.filter((t) => t.kycStatus === 'APPROVED');
  const currentTech =
    approvedTechs.find((t) => t.id === activeTechnicianId) ?? approvedTechs[0];

  const bookings = Array.isArray(snapshot?.bookings) ? snapshot.bookings : [];
  const categories = Array.isArray(snapshot?.categories)
    ? snapshot.categories
    : [];

  const incomingJobs = currentTech
    ? getProviderIncomingRequests(bookings, currentTech.id)
    : [];

  const activeExecutionJobs = currentTech
    ? getProviderActiveJobs(bookings, currentTech.id)
    : [];

  const completedJobs = bookings.filter((b) => b.status === 'COMPLETED');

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

  const handleDecline = async (bookingId: string, reason?: string): Promise<boolean> => {
    setBusyJobId(bookingId);
    try {
      await updateBookingAction(bookingId, {
        action: 'DECLINE',
        technicianId: currentTech.id,
        declineReason: reason,
      });
      notify({
        title: `Declined ${bookingId}`,
        description: reason ? 'The booking was declined with your reason.' : 'Booking status updated.',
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
        description: 'The appointment remains unchanged while the customer reviews the new time.',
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

  const handleVerifyOtp = async (bookingId: string, otp: string) => {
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
      <ProviderWelcomeGreeting providerName={currentTech.name} />

      <ProviderProfileSummary technician={currentTech} categories={categories}>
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
            {approvedTechs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name || 'Unnamed provider'}
              </option>
            ))}
          </select>
        </div>

      </ProviderProfileSummary>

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

      <ProviderJobStatistics bookings={bookings} providerId={currentTech.id} />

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

      <ProviderEarningsSummary bookings={bookings} providerId={currentTech.id} />

      <ProviderPerformanceSummary
        bookings={bookings}
        technician={currentTech}
      />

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
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Wrench className="h-4.5 w-4.5 text-[#2563EB]" />
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Active Job Details & Execution
          </h2>
          <Badge variant="blue" className="tabular-nums">
            {activeExecutionJobs.length} active
          </Badge>
        </div>

        {snapshotError && (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Job refresh failed: {snapshotError}. Displayed job details may be out of date.
          </p>
        )}

        {activeExecutionJobs.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No active jobs
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Jobs assigned to you will appear here with their appointment details and current workflow stage.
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
