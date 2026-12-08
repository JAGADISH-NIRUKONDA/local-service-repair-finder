'use client';

import { Briefcase, IndianRupee, Star, TrendingUp } from 'lucide-react';
import { Technician } from '@/lib/types';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Card } from '@/components/ui/card';

export function EarningsSummary({ technician }: { technician: Technician }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Jobs Completed
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <Briefcase className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900">
          <AnimatedNumber value={technician.completedJobs} />
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Lifetime verified completions
        </p>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Average Rating
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B]">
            <Star className="h-4 w-4 fill-[#F59E0B]" />
          </div>
        </div>
        <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900">
          <AnimatedNumber value={technician.rating} decimals={1} />
          <span className="ml-1 text-base font-semibold text-slate-400">
            / 5.0
          </span>
        </p>
        <p className="mt-1 text-xs text-[#059669] font-medium">
          Top 5% in {technician.area.split('&')[0].trim()}
        </p>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Weekly Earnings
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
            <IndianRupee className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 font-heading text-3xl font-extrabold text-slate-900">
          <AnimatedNumber
            value={technician.weeklyEarnings}
            prefix="₹"
            indianFormat
          />
        </p>
        <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#059669]">
          <TrendingUp className="h-3.5 w-3.5" />
          Instant payout enabled
        </p>
      </Card>
    </div>
  );
}
