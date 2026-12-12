'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BadgeDollarSign,
  CalendarDays,
  Clock3,
  IndianRupee,
  Wallet,
} from 'lucide-react';
import {
  getProviderEarningsSummary,
  type EarningsPeriod,
} from '@/lib/providerEarnings';
import type { Booking } from '@/lib/types';
import { Card } from '@/components/ui/card';

const PERIODS: { value: EarningsPeriod; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
];

const PERIOD_LABELS: Record<EarningsPeriod, string> = {
  today: 'today',
  week: 'this week',
  month: 'this month',
  year: 'this year',
};

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function formatMoney(amount: number): string {
  return currencyFormatter.format(amount);
}

export function ProviderEarningsSummary({
  bookings,
  providerId,
}: {
  bookings: Booking[];
  providerId: string;
}) {
  const [period, setPeriod] = useState<EarningsPeriod>('month');
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(new Date());
    updateNow();
    const intervalId = window.setInterval(updateNow, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const earnings = useMemo(
    () =>
      now
        ? getProviderEarningsSummary(bookings, providerId, period, now)
        : null,
    [bookings, providerId, period, now]
  );

  const summaries = [
    {
      label: "Today's Earnings",
      value: earnings?.today.netEarnings,
      detail: earnings
        ? `${earnings.today.completedBookings} completed jobs today`
        : 'Loading earnings',
      Icon: CalendarDays,
      tone: 'blue',
    },
    {
      label: "This Week's Earnings",
      value: earnings?.week.netEarnings,
      detail: earnings
        ? `${earnings.week.completedBookings} completed jobs this week`
        : 'Loading earnings',
      Icon: Clock3,
      tone: 'violet',
    },
    {
      label: "This Month's Earnings",
      value: earnings?.month.netEarnings,
      detail: earnings
        ? `${earnings.month.completedBookings} completed jobs this month`
        : 'Loading earnings',
      Icon: IndianRupee,
      tone: 'emerald',
    },
    {
      label: 'Pending Earnings',
      value: earnings?.pendingEarnings,
      detail: 'Payment status is not recorded',
      Icon: Clock3,
      tone: 'amber',
    },
    {
      label: 'Paid Earnings',
      value: earnings?.paidEarnings,
      detail: 'No payment transaction history is available',
      Icon: BadgeDollarSign,
      tone: 'slate',
    },
    {
      label: 'Available Balance',
      value: earnings?.availableBalance,
      detail: 'No payout balance is recorded',
      Icon: Wallet,
      tone: 'slate',
    },
  ] as const;

  return (
    <section aria-labelledby="provider-earnings-title" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="provider-earnings-title"
            className="font-heading text-xl font-extrabold text-slate-900"
          >
            Earnings & Payments
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Completed job earnings calculated from recorded bookings.
          </p>
        </div>
        <div
          role="group"
          aria-label="Filter earnings by date"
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

      <Card className="overflow-hidden border-0 bg-gradient-to-br from-[#0F766E] to-[#059669] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-50">
              Total Earnings {period === 'today' ? 'Today' : `- ${PERIODS.find((item) => item.value === period)?.label}`}
            </p>
            <p className="mt-2 font-heading text-4xl font-extrabold tabular-nums sm:text-5xl">
              {earnings ? formatMoney(earnings.selectedPeriod.netEarnings) : '—'}
            </p>
            <p className="mt-2 text-sm text-emerald-50">
              {earnings
                ? `${earnings.selectedPeriod.completedBookings} completed ${earnings.selectedPeriod.completedBookings === 1 ? 'job' : 'jobs'} ${PERIOD_LABELS[period]}`
                : 'Loading earnings'}
            </p>
          </div>
          <div className="grid w-full gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 sm:grid-cols-3 lg:max-w-2xl">
            <BreakdownItem
              label="Gross service value"
              value={earnings?.selectedPeriod.grossServiceValue}
              detail="Service charge + parts"
            />
            <BreakdownItem
              label="Recorded platform fees"
              value={earnings?.selectedPeriod.platformFees}
              detail="Separate customer fee"
            />
            <BreakdownItem
              label="Provider net earnings"
              value={earnings?.selectedPeriod.netEarnings}
              detail="Existing completion credit rule"
            />
          </div>
        </div>
      </Card>

      {earnings?.selectedPeriod.completedBookings === 0 && (
        <Card className="p-4 text-center sm:p-5">
          <p className="text-sm font-semibold text-slate-700">
            No completed jobs with earnings for {PERIOD_LABELS[period]}.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Earnings appear here after a booking is marked completed.
          </p>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {summaries.map(({ label, value, detail, Icon, tone }) => (
          <EarningsCard
            key={label}
            label={label}
            value={value}
            detail={detail}
            Icon={Icon}
            tone={tone}
          />
        ))}
      </div>

      <p className="text-xs leading-5 text-slate-500">
        Provider net follows the existing completion rule: full standard service charge plus 10% of parts cost, rounded to the nearest rupee. The app records a platform fee but does not record commission settlements or payouts, so pending, paid, and available balance are not tracked.
      </p>
    </section>
  );
}

function BreakdownItem({
  label,
  value,
  detail,
}: {
  label: string;
  value: number | undefined;
  detail: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-emerald-50">{label}</p>
      <p className="mt-1 break-words font-heading text-lg font-bold tabular-nums">
        {value === undefined ? '—' : formatMoney(value)}
      </p>
      <p className="mt-1 text-[11px] text-emerald-50/90">{detail}</p>
    </div>
  );
}

function EarningsCard({
  label,
  value,
  detail,
  Icon,
  tone,
}: {
  label: string;
  value: number | null | undefined;
  detail: string;
  Icon: typeof Wallet;
  tone: 'blue' | 'violet' | 'emerald' | 'amber' | 'slate';
}) {
  const tones = {
    blue: 'bg-blue-50 text-[#2563EB]',
    violet: 'bg-violet-50 text-violet-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-slate-500',
  };

  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-3 break-words font-heading text-2xl font-extrabold text-slate-900 tabular-nums">
            {value === undefined ? '—' : value === null ? 'Not tracked' : formatMoney(value)}
          </p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon aria-hidden="true" className="h-4.5 w-4.5" />
        </div>
      </div>
      <p className="mt-3 min-h-8 text-xs leading-4 text-slate-500">{detail}</p>
    </Card>
  );
}
