'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  Star,
  UsersRound,
  XCircle,
} from 'lucide-react';
import {
  calculateProviderPerformance,
  type PerformancePeriod,
} from '@/lib/providerPerformance';
import type { Booking, Technician } from '@/lib/types';
import { Card } from '@/components/ui/card';

const PERIODS: { value: PerformancePeriod; label: string }[] = [
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
];

const PERIOD_LABELS: Record<PerformancePeriod, string> = {
  week: 'this week',
  month: 'this month',
  year: 'this year',
};

export function ProviderPerformanceSummary({
  bookings,
  technician,
}: {
  bookings: Booking[];
  technician: Technician;
}) {
  const [period, setPeriod] = useState<PerformancePeriod>('month');
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(new Date());
    updateNow();
    const intervalId = window.setInterval(updateNow, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const metrics = useMemo(
    () =>
      now
        ? calculateProviderPerformance(bookings, technician.id, period, now)
        : null,
    [bookings, technician.id, period, now]
  );
  const rating =
    Number.isFinite(technician.rating) &&
    technician.rating >= 0 &&
    technician.rating <= 5
      ? technician.rating
      : null;
  const ratingProgress =
    rating === null ? null : Math.min(100, Math.max(0, (rating / 5) * 100));

  const cards = [
    {
      label: 'Total Jobs Completed',
      value: metrics?.completedJobs,
      detail: metrics
        ? `${metrics.completedJobs} completed from ${metrics.totalJobs} requests received ${PERIOD_LABELS[period]}`
        : 'Loading performance',
      Icon: BriefcaseBusiness,
      tone: 'blue',
    },
    {
      label: 'Job Completion Rate',
      value: metrics?.completionRate,
      suffix: '%',
      detail: metrics
        ? `${metrics.completedJobs} completed / ${metrics.acceptedJobs} accepted`
        : 'Loading performance',
      progress: metrics?.completionRate,
      Icon: CheckCircle2,
      tone: 'emerald',
    },
    {
      label: 'Job Acceptance Rate',
      value: metrics?.acceptanceRate,
      suffix: '%',
      detail: metrics
        ? `${metrics.acceptedJobs} accepted / ${metrics.totalJobs} provider requests`
        : 'Loading performance',
      progress: metrics?.acceptanceRate,
      Icon: CalendarCheck2,
      tone: 'blue',
    },
    {
      label: 'Job Cancellation Rate',
      value: null,
      detail: 'Cancellation status is not recorded',
      Icon: XCircle,
      tone: 'slate',
    },
    {
      label: 'Average Customer Rating',
      value: rating,
      suffix: rating === null ? undefined : ' / 5',
      decimals: 1,
      detail: 'Stored all-time rating; review count is unavailable',
      progress: ratingProgress,
      Icon: Star,
      tone: 'amber',
    },
    {
      label: 'Total Customer Reviews',
      value: null,
      detail: 'Review records and review counts are not stored',
      Icon: UsersRound,
      tone: 'slate',
    },
    {
      label: 'On-Time Completion Rate',
      value: null,
      detail: 'No machine-readable due date or completion deadline exists',
      Icon: Clock3,
      tone: 'slate',
    },
  ] as const;

  return (
    <section aria-labelledby="provider-performance-title" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="provider-performance-title"
            className="font-heading text-xl font-extrabold text-slate-900"
          >
            Provider Performance
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Booking outcomes for jobs requested {PERIOD_LABELS[period]}.
          </p>
        </div>
        <div
          role="group"
          aria-label="Filter provider performance by date"
          className="flex w-full flex-wrap gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1 sm:w-auto"
        >
          {PERIODS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={period === option.value}
              onClick={() => setPeriod(option.value)}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:flex-none ${
                period === option.value
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {metrics?.totalJobs === 0 && (
        <Card className="p-4 text-center sm:p-5">
          <p className="text-sm font-semibold text-slate-700">
            No provider jobs were received {PERIOD_LABELS[period]}.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Performance rates will appear as jobs are accepted and completed.
          </p>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <PerformanceCard
            key={card.label}
            label={card.label}
            value={card.value}
            suffix={'suffix' in card ? card.suffix : undefined}
            decimals={'decimals' in card ? card.decimals : undefined}
            detail={card.detail}
            progress={'progress' in card ? card.progress : undefined}
            Icon={card.Icon}
            tone={card.tone}
          />
        ))}
      </div>

      <p className="text-xs leading-5 text-slate-500">
        Booking rates use records grouped by request creation date. Acceptance is based on reaching the existing ASSIGNED stage; completion is completed jobs divided by accepted jobs. Rating is an all-time technician aggregate and is not recalculated by period.
      </p>
    </section>
  );
}

function PerformanceCard({
  label,
  value,
  suffix,
  decimals,
  detail,
  progress,
  Icon,
  tone,
}: {
  label: string;
  value: number | null | undefined;
  suffix?: string;
  decimals?: number;
  detail: string;
  progress?: number | null;
  Icon: typeof BriefcaseBusiness;
  tone: 'blue' | 'emerald' | 'slate' | 'amber';
}) {
  const tones = {
    blue: 'bg-blue-50 text-[#2563EB]',
    emerald: 'bg-emerald-50 text-emerald-600',
    slate: 'bg-slate-100 text-slate-500',
    amber: 'bg-amber-50 text-amber-600',
  };

  const valueLabel =
    value === undefined
      ? '—'
      : value === null
        ? 'Not tracked'
        : `${decimals === undefined ? value : value.toFixed(decimals)}${suffix ?? ''}`;

  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-3 break-words font-heading text-2xl font-extrabold text-slate-900 tabular-nums">
            {valueLabel}
          </p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon aria-hidden="true" className="h-4.5 w-4.5" />
        </div>
      </div>
      <p className="mt-3 min-h-8 text-xs leading-4 text-slate-500">{detail}</p>
      {progress !== undefined && progress !== null && (
        <div
          role="progressbar"
          aria-label={`${label} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className={`h-full rounded-full ${tone === 'amber' ? 'bg-amber-500' : tone === 'emerald' ? 'bg-emerald-500' : 'bg-[#2563EB]'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </Card>
  );
}
