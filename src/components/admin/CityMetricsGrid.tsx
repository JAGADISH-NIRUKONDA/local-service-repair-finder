'use client';

import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { CityMetrics, DisputeRecord } from '@/lib/types';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface CityMetricsGridProps {
  metrics: CityMetrics;
  disputes: DisputeRecord[];
  onResolveDispute: (
    disputeId: string,
    status: 'RESOLVED' | 'REFUNDED'
  ) => Promise<void>;
}

export function CityMetricsGrid({
  metrics,
  disputes,
  onResolveDispute,
}: CityMetricsGridProps) {
  return (
    <div className="space-y-6">
      {/* Live KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Bookings
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900">
            <AnimatedNumber value={metrics.activeBookings} />
          </p>
          <p className="mt-1 text-xs text-slate-500">
            +{metrics.completedBookings} completed today
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Verified Technicians
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900">
            <AnimatedNumber value={metrics.verifiedTechnicians} />
          </p>
          <p className="mt-1 text-xs text-amber-600 font-medium">
            {metrics.pendingKycCount} pending KYC review
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Avg Response Time
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900">
            <AnimatedNumber value={metrics.avgResponseMinutes} suffix="m" />
          </p>
          <p className="mt-1 text-xs text-[#059669] font-medium">
            Within 20m SLA target
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Open Disputes
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900">
            <AnimatedNumber value={metrics.openDisputes} />
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Price-protection guarantee
          </p>
        </Card>
      </div>

      {/* Dispute & Refund Log */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] p-5">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Dispute & Refund Log
            </h2>
            <p className="text-xs text-slate-500">
              Audit overcharge reports & issue instant customer refunds
            </p>
          </div>
          <Badge variant="slate" className="tabular-nums">
            {disputes.length} records
          </Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dispute / Booking</TableHead>
              <TableHead>Parties</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Refund</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Resolution</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {disputes.map((dispute) => (
              <TableRow key={dispute.id}>
                <TableCell>
                  <p className="font-heading text-xs font-bold text-slate-900 tabular-nums">
                    {dispute.id}
                  </p>
                  <p className="text-xs text-[#2563EB] tabular-nums">
                    {dispute.bookingId}
                  </p>
                </TableCell>
                <TableCell>
                  <p className="text-xs font-semibold text-slate-800">
                    {dispute.customerName}
                  </p>
                  <p className="text-xs text-slate-500">
                    vs {dispute.technicianName}
                  </p>
                </TableCell>
                <TableCell className="max-w-xs text-xs text-slate-600">
                  {dispute.reason}
                </TableCell>
                <TableCell className="font-heading text-sm font-bold text-slate-900 tabular-nums">
                  ₹{dispute.refundAmount}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      dispute.status === 'OPEN'
                        ? 'amber'
                        : dispute.status === 'REFUNDED'
                        ? 'blue'
                        : 'emerald'
                    }
                  >
                    {dispute.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {dispute.status === 'OPEN' ? (
                    <div className="inline-flex items-center gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onResolveDispute(dispute.id, 'REFUNDED')}
                        className="rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                      >
                        Issue Refund
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onResolveDispute(dispute.id, 'RESOLVED')}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Resolve
                      </motion.button>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">
                      Closed
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
