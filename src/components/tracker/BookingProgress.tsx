'use client';

import { motion } from 'framer-motion';
import { Check, Clock, Navigation, ShieldCheck, Wrench } from 'lucide-react';
import { BookingStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEPS = [
  { key: 'BOOKED', label: 'Booked', icon: Clock },
  { key: 'ASSIGNED', label: 'Technician Assigned', icon: ShieldCheck },
  { key: 'ON_THE_WAY', label: 'On the Way', icon: Navigation },
  { key: 'COMPLETED', label: 'Completed', icon: Check },
] as const;

function getStepIndex(status: BookingStatus): number {
  switch (status) {
    case 'BOOKED':
      return 0;
    case 'ASSIGNED':
      return 1;
    case 'ON_THE_WAY':
    case 'IN_PROGRESS':
      return 2;
    case 'COMPLETED':
      return 3;
    case 'DECLINED':
      return 0;
  }
}

export function BookingProgress({ status }: { status: BookingStatus }) {
  if (status === 'DECLINED') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
        This request was declined by the technician due to a schedule conflict.
        Please book another available pro from the discovery page.
      </div>
    );
  }

  const currentIdx = getStepIndex(status);
  const progressPercent = (currentIdx / (STEPS.length - 1)) * 100;

  return (
    <div className="space-y-4">
      <div className="relative flex items-center justify-between">
        {/* Track Background */}
        <div className="absolute left-5 right-5 top-5 h-1 rounded-full bg-slate-200" />
        {/* Animated Fill */}
        <motion.div
          className="absolute left-5 top-5 h-1 rounded-full bg-[#10B981]"
          initial={{ width: 0 }}
          animate={{ width: `calc(${progressPercent}% - 2.5rem * ${progressPercent / 100})` }}
          transition={{ type: 'spring', stiffness: 220, damping: 28 }}
        />

        {STEPS.map((step, index) => {
          const Icon =
            index === 2 && status === 'IN_PROGRESS' ? Wrench : step.icon;
          const isCompleted = index < currentIdx || status === 'COMPLETED';
          const isCurrent = index === currentIdx && status !== 'COMPLETED';

          return (
            <div
              key={step.key}
              className="relative z-10 flex flex-1 flex-col items-center text-center"
            >
              <motion.div
                initial={false}
                animate={{
                  scale: isCurrent ? 1.08 : 1,
                }}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors',
                  isCompleted
                    ? 'border-[#10B981] bg-[#10B981] text-white'
                    : isCurrent
                    ? 'border-[#2563EB] bg-white text-[#2563EB] shadow-md shadow-blue-600/15'
                    : 'border-slate-200 bg-white text-slate-400'
                )}
              >
                <Icon className="h-4.5 w-4.5" />
              </motion.div>
              <span
                className={cn(
                  'mt-2 text-[11px] font-semibold leading-tight sm:text-xs',
                  isCompleted
                    ? 'text-[#059669]'
                    : isCurrent
                    ? 'text-[#2563EB]'
                    : 'text-slate-400'
                )}
              >
                {index === 2 && status === 'IN_PROGRESS'
                  ? 'Work in Progress'
                  : step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
