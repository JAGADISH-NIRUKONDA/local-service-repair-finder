'use client';

import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface SafetyOtpCardProps {
  otp: string;
  verified: boolean;
}

export function SafetyOtpCard({ otp, verified }: SafetyOtpCardProps) {
  const digits = otp.split('');

  return (
    <Card
      className={
        verified
          ? 'border-emerald-200 bg-emerald-50/50 p-5'
          : 'border-blue-200 bg-linear-to-br from-blue-50/80 via-white to-slate-50 p-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {verified ? (
            <ShieldCheck className="h-5 w-5 text-[#10B981]" />
          ) : (
            <LockKeyhole className="h-5 w-5 text-[#2563EB]" />
          )}
          <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-slate-900">
            Safety Start OTP
          </h3>
        </div>
        <Badge variant={verified ? 'emerald' : 'blue'}>
          {verified ? 'Verified by Technician' : 'Required to Start Repair'}
        </Badge>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        {digits.map((digit, idx) => (
          <div
            key={idx}
            className={`flex h-14 w-12 items-center justify-center rounded-2xl border font-heading text-2xl font-extrabold tabular-nums shadow-xs ${
              verified
                ? 'border-emerald-200 bg-white text-[#059669]'
                : 'border-blue-200 bg-white text-[#2563EB]'
            }`}
          >
            {digit}
          </div>
        ))}
      </div>

      <p className="mt-3 text-center text-xs text-slate-600">
        {verified
          ? 'Your 4-digit Safety OTP was verified upon technician arrival.'
          : 'Share this 4-digit code with your technician only after they arrive at your door.'}
      </p>
    </Card>
  );
}
