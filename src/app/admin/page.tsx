'use client';

import { ShieldCheck } from 'lucide-react';
import { useLiveSync } from '@/hooks/useLiveSync';
import { KycStatus } from '@/lib/types';
import { CityMetricsGrid } from '@/components/admin/CityMetricsGrid';
import { KycQueueTable } from '@/components/admin/KycQueueTable';
import { BaseRateManager } from '@/components/admin/BaseRateManager';

export default function AdminOperationsPage() {
  const {
    snapshot,
    loading,
    updateTechnicianKyc,
    updateCategoryRate,
    resolveDispute,
    notify,
  } = useLiveSync();

  if (loading && !snapshot) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  if (!snapshot) return null;

  const handleKyc = async (technicianId: string, status: KycStatus) => {
    try {
      await updateTechnicianKyc(technicianId, status);
      notify({
        title: `KYC ${status === 'APPROVED' ? 'Approved' : 'Updated'}`,
        description:
          status === 'APPROVED'
            ? 'Technician is now live in Customer Discovery.'
            : 'Technician verification status updated.',
        variant: status === 'APPROVED' ? 'success' : 'default',
      });
    } catch (err) {
      notify({
        title: 'KYC update failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const handleRateSave = async (
    categoryId: string,
    baseInspectionFee: number,
    standardServiceCharge: number
  ) => {
    try {
      await updateCategoryRate(
        categoryId,
        baseInspectionFee,
        standardServiceCharge
      );
      notify({
        title: 'Platform Base Rate Updated',
        description: `New ₹${baseInspectionFee} inspection fee is live across Customer Discovery.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Rate update failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const handleDispute = async (
    disputeId: string,
    status: 'RESOLVED' | 'REFUNDED'
  ) => {
    try {
      await resolveDispute(disputeId, status);
      notify({
        title: `Dispute ${disputeId} ${
          status === 'REFUNDED' ? 'Refunded' : 'Resolved'
        }`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Dispute update failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <ShieldCheck className="h-4 w-4" />
            <span>City Operations Control</span>
          </div>
          <h1 className="mt-1 font-heading text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Admin Operations Panel
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage technician KYC approvals, transparent base rates, and live
            city metrics.
          </p>
        </div>
      </div>

      {/* Live City Metrics & Dispute Log */}
      <CityMetricsGrid
        metrics={snapshot.metrics}
        disputes={snapshot.disputes}
        onResolveDispute={handleDispute}
      />

      {/* Technician KYC Verification Queue */}
      <KycQueueTable
        technicians={snapshot.technicians}
        categories={snapshot.categories}
        onUpdateKyc={handleKyc}
      />

      {/* Fixed Base-Rate Manager */}
      <BaseRateManager
        categories={snapshot.categories}
        onSaveRate={handleRateSave}
      />
    </div>
  );
}
