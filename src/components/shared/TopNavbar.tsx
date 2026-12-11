'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Radio, ShieldCheck, UserPlus, Wrench } from 'lucide-react';
import { useLiveSync } from '@/hooks/useLiveSync';

export function TopNavbar() {
  const pathname = usePathname() || '/';
  const { snapshot, connected } = useLiveSync();

  const activeBooking = snapshot?.bookings.find(
    (b) => b.status !== 'COMPLETED' && b.status !== 'DECLINED'
  );

  const roleLabel = pathname.startsWith('/provider')
    ? 'Technician Console'
    : pathname.startsWith('/admin')
    ? 'Admin Operations'
    : pathname.startsWith('/bookings')
    ? 'Live Booking Tracker'
    : 'Customer Discovery';

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm shadow-blue-600/20">
              <Wrench className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading text-base font-bold text-slate-900">
                  FixTrust
                </span>
                <span className="hidden rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#059669] sm:inline-block">
                  Upfront Pricing
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                {roleLabel}
              </p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 md:flex">
            <Radio
              className={`h-3.5 w-3.5 ${
                connected ? 'text-[#10B981]' : 'text-amber-500'
              }`}
            />
            <span>{connected ? 'Live Sync' : 'Connecting'}</span>
          </div>

          {activeBooking && !pathname.startsWith(`/bookings/${activeBooking.id}`) && (
            <Link
              href={`/bookings/${activeBooking.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-100"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
              <span>Track {activeBooking.id}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}

          {!pathname.startsWith('/register') && (
            <Link
              href="/register"
              aria-label="Create a customer account"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 sm:px-3"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Create account</span>
              <span className="sm:hidden">Sign up</span>
            </Link>
          )}

          <div className="hidden items-center gap-1 text-xs font-medium text-slate-500 sm:flex">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            <span>KYC Verified Pros</span>
          </div>
        </div>
      </div>
    </header>
  );
}
