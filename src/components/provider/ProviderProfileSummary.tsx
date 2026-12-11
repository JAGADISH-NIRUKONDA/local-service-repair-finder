'use client';

import type { ReactNode } from 'react';
import {
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  IdCard,
  Mail,
  Pencil,
  Phone,
  UserRound,
  Wrench,
} from 'lucide-react';
import { getProviderInitials, getProviderProfileCompletion } from '@/lib/providerProfile';
import { ServiceCategory, Technician } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

function getVerification(technician: Technician) {
  switch (technician.kycStatus) {
    case 'APPROVED':
      return { label: 'Verified', variant: 'emerald' as const };
    case 'PENDING':
      return { label: 'Verification pending', variant: 'amber' as const };
    case 'REJECTED':
      return { label: 'Verification needs attention', variant: 'red' as const };
  }
}

export function ProviderProfileSummary({
  technician,
  categories,
  children,
}: {
  technician: Technician;
  categories: ServiceCategory[];
  children?: ReactNode;
}) {
  const primaryCategory = categories.find((category) =>
    technician.categoryIds.includes(category.id)
  );
  const completion = getProviderProfileCompletion(technician, primaryCategory?.name);
  const verification = getVerification(technician);
  const initials = technician.avatarInitials.trim() || getProviderInitials(technician.name);

  const profileDetails = [
    { label: 'Provider ID', value: technician.id || 'Not available', Icon: IdCard },
    { label: 'Email address', value: 'Not available', Icon: Mail },
    { label: 'Mobile number', value: technician.phone.trim() || 'Not provided', Icon: Phone },
    {
      label: 'Professional designation',
      value: technician.specialty.trim() || 'Not provided',
      Icon: BriefcaseBusiness,
    },
    { label: 'Primary service category', value: primaryCategory?.name || 'Not provided', Icon: Wrench },
    { label: 'Years of experience', value: 'Not available', Icon: BriefcaseBusiness },
    { label: 'Account registration date', value: 'Not available', Icon: CalendarDays },
  ];

  return (
    <Card className="overflow-hidden p-5 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div
            aria-label={initials ? `${technician.name || 'Provider'} avatar` : 'Default provider avatar'}
            className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl font-heading text-lg font-bold text-white shadow-sm ring-2 ring-white"
            style={{ backgroundColor: technician.accentColor || '#2563EB' }}
            role="img"
          >
            {initials || <UserRound aria-hidden="true" className="h-7 w-7" />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words font-heading text-xl font-extrabold text-slate-900">
                {technician.name.trim() || 'Provider name not provided'}
              </h2>
              <Badge variant={verification.variant}>
                {technician.kycStatus === 'APPROVED' && (
                  <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                {verification.label}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {technician.area.trim() || 'Service area not provided'}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:justify-end">
          {children}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            title="Profile editing is not available in this application yet."
            aria-label="Edit profile unavailable"
          >
            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            Edit profile
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-x-8 gap-y-5 border-t border-slate-100 pt-5 sm:grid-cols-2 xl:grid-cols-3">
        {profileDetails.map(({ label, value, Icon }) => (
          <div key={label} className="flex min-w-0 items-start gap-3">
            <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                {value}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-slate-100 pt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">Profile completion</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Based on the 10 profile fields shown here.
            </p>
          </div>
          <span className="shrink-0 font-heading text-lg font-bold text-[#2563EB] tabular-nums">
            {completion}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Provider profile completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completion}
          className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className="h-full rounded-full bg-[#2563EB] transition-[width]"
            style={{ width: `${completion}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Email, experience, and account registration date are not present in the current provider profile record.
        </p>
      </div>
    </Card>
  );
}
