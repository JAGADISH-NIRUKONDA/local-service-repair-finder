'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  Ban,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  Clock3,
  PackageCheck,
  XCircle,
} from 'lucide-react';
import {
  calculateProviderJobStatistics,
  type JobStatisticsPeriod,
} from '@/lib/providerJobStatistics';
import type { Booking } from '@/lib/types';
import { Card } from '@/components/ui/card';

const PERIODS: { value: JobStatisticsPeriod; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
];

const PERIOD_LABELS: Record<JobStatisticsPeriod, string> = {
  today: 'today',
  week: 'this week',
  month: 'this month',
  year: 'this year',
};

export function ProviderJobStatistics({
  bookings,
  providerId,
}: {
  bookings: Booking[];
  providerId: string;
}) {
  const [period, setPeriod] = useState<JobStatisticsPeriod>('month');
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(new Date());
    updateNow();
    const intervalId = window.setInterval(updateNow, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const statistics = useMemo(
    () =>
      now
        ? calculateProviderJobStatistics(bookings, providerId, period, now)
        : null,
    [bookings, providerId, period, now]
  );

  const cards = [
    {
      label: 'New Jobs',
      value: statistics?.new,
      detail: 'Booked within the last 24 hours',
      Icon: ArrowDownLeft,
      color: 'blue',
    },
    {
      label: 'Pending Jobs',
      value: statistics?.pending,
      detail: 'Booked over 24 hours ago',
      Icon: Clock3,
      color: 'amber',
    },
    {
      label: 'Accepted Jobs',
      value: statistics?.accepted,
      detail: 'Reached the assigned stage',
      Icon: CheckCircle2,
      color: 'emerald',
    },
    {
      label: 'Rejected Jobs',
      value: statistics?.rejected,
      detail: 'Declined requests',
      Icon: XCircle,
      color: 'red',
    },
    {
      label: 'Upcoming Jobs',
      value: statistics?.upcoming,
      detail: 'Assigned or en route',
      Icon: CalendarClock,
      color: 'indigo',
    },
    {
      label: 'In Progress',
      value: statistics?.inProgress,
      detail: 'Currently being serviced',
      Icon: Activity,
      color: 'violet',
    },
    {
      label: 'Completed Jobs',
      value: statistics?.completed,
      detail: 'Successfully completed',
      Icon: PackageCheck,
      color: 'emerald',
    },
    {
      label: 'Cancelled Jobs',
      value: statistics?.cancelled,
      detail: 'Cancellation status is not tracked',
      Icon: Ban,
      color: 'slate',
    },
  ] as const;

  return (
    <section aria-labelledby="provider-job-statistics-title" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="provider-job-statistics-title"
            className="font-heading text-xl font-extrabold text-slate-900"
          >
            Job Statistics
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track your booking activity {PERIOD_LABELS[period]}.
          </p>
        </div>
        <div
          role="group"
          aria-label="Filter job statistics by date"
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

      <Card className="overflow-hidden border-0 bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] p-5 text-white shadow-md sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-blue-100">Total Jobs</p>
            <p className="mt-2 font-heading text-4xl font-extrabold tabular-nums sm:text-5xl">
              {statistics?.total ?? '—'}
            </p>
            <p className="mt-2 text-sm text-blue-100">
              {statistics
                ? statistics.total === 0
                  ? `No jobs ${PERIOD_LABELS[period]}`
                  : `Unique bookings ${PERIOD_LABELS[period]}`
                : 'Loading statistics'}
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <BriefcaseBusiness aria-hidden="true" className="h-6 w-6" />
          </div>
        </div>
      </Card>

      {statistics?.total === 0 && (
        <Card className="p-4 text-center sm:p-5">
          <p className="text-sm font-semibold text-slate-700">
            No jobs found for this time period.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Choose another date filter to review your booking activity.
          </p>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, detail, Icon, color }) => (
          <StatisticCard
            key={label}
            label={label}
            value={value}
            detail={detail}
            Icon={Icon}
            color={color}
          />
        ))}
      </div>
    </section>
  );
}

function StatisticCard({
  label,
  value,
  detail,
  Icon,
  color,
}: {
  label: string;
  value: number | null | undefined;
  detail: string;
  Icon: typeof BriefcaseBusiness;
  color: 'blue' | 'amber' | 'emerald' | 'red' | 'indigo' | 'violet' | 'slate';
}) {
  const iconColors = {
    blue: 'bg-blue-50 text-[#2563EB]',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    violet: 'bg-violet-50 text-violet-600',
    slate: 'bg-slate-100 text-slate-500',
  };

  return (
    <Card className="min-w-0 p-4 transition-shadow hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900 tabular-nums">
            {value === undefined ? '—' : value === null ? 'N/A' : value}
          </p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconColors[color]}`}>
          <Icon aria-hidden="true" className="h-4.5 w-4.5" />
        </div>
      </div>
      <p className="mt-3 min-h-8 text-xs leading-4 text-slate-500">{detail}</p>
    </Card>
  );
}
