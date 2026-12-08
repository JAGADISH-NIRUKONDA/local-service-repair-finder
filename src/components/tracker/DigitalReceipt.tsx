'use client';

import { Receipt, ShieldCheck } from 'lucide-react';
import { Booking, ServiceCategory } from '@/lib/types';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface DigitalReceiptProps {
  booking: Booking;
  category?: ServiceCategory;
}

export function DigitalReceipt({ booking, category }: DigitalReceiptProps) {
  const { pricing } = booking;
  const repairActive =
    booking.otpVerified ||
    booking.status === 'IN_PROGRESS' ||
    booking.status === 'COMPLETED';

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
        <div className="flex items-center gap-2">
          <Receipt className="h-4.5 w-4.5 text-[#2563EB]" />
          <h3 className="font-heading text-base font-bold text-slate-900">
            Itemized Digital Receipt
          </h3>
        </div>
        <Badge variant={booking.status === 'COMPLETED' ? 'emerald' : 'slate'}>
          {booking.status === 'COMPLETED' ? 'Final Invoice' : 'Live Estimate'}
        </Badge>
      </div>

      <div className="mt-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-slate-600">
              Base Inspection Fee ({category?.name ?? 'Service'})
            </span>
            {pricing.inspectionWaived && (
              <Badge variant="emerald" className="text-[10px]">
                Waived on repair
              </Badge>
            )}
          </div>
          <span
            className={`font-semibold tabular-nums ${
              pricing.inspectionWaived
                ? 'text-slate-400 line-through'
                : 'text-slate-900'
            }`}
          >
            ₹{pricing.baseInspectionFee}
          </span>
        </div>

        {repairActive && (
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Standard Repair Labor</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              <AnimatedNumber value={pricing.standardServiceCharge} prefix="₹" />
            </span>
          </div>
        )}

        {(pricing.sparePartsCost > 0 || booking.status === 'COMPLETED') && (
          <div className="flex items-center justify-between">
            <div>
              <span className="text-slate-600">Spare Parts</span>
              {pricing.sparePartsNote && (
                <p className="text-xs text-slate-400">{pricing.sparePartsNote}</p>
              )}
            </div>
            <span className="font-semibold text-slate-900 tabular-nums">
              <AnimatedNumber value={pricing.sparePartsCost} prefix="₹" />
            </span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-slate-600">Platform Safety & Warranty Fee</span>
          <span className="font-semibold text-slate-900 tabular-nums">
            ₹{pricing.platformFee}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-dashed border-[#E2E8F0] pt-3.5">
          <div>
            <p className="font-heading text-base font-bold text-slate-900">
              {booking.status === 'COMPLETED' ? 'Total Paid' : 'Current Payable'}
            </p>
            <p className="flex items-center gap-1 text-xs text-[#059669]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero hidden surge charges
            </p>
          </div>
          <p className="font-heading text-2xl font-extrabold text-slate-900">
            <AnimatedNumber value={pricing.totalAmount} prefix="₹" />
          </p>
        </div>
      </div>
    </Card>
  );
}
