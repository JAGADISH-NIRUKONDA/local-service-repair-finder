'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { ShieldCheck, User, Wrench, LayoutDashboard } from 'lucide-react';
import { useLiveSync } from '@/hooks/useLiveSync';
import { cn } from '@/lib/utils';

const ROLES = [
  {
    id: 'customer',
    label: 'Customer',
    href: '/',
    icon: User,
    match: (path: string) => path === '/' || path.startsWith('/bookings'),
  },
  {
    id: 'technician',
    label: 'Technician',
    href: '/provider',
    icon: Wrench,
    match: (path: string) => path.startsWith('/provider'),
  },
  {
    id: 'admin',
    label: 'Admin',
    href: '/admin',
    icon: LayoutDashboard,
    match: (path: string) => path.startsWith('/admin'),
  },
] as const;

export function DemoRoleSwitcher() {
  const pathname = usePathname() || '/';
  const { snapshot, connected } = useLiveSync();

  const pendingJobsCount =
    snapshot?.bookings.filter((b) => b.status === 'BOOKED').length ?? 0;
  const pendingKycCount = snapshot?.metrics.pendingKycCount ?? 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
      <nav
        aria-label="Demo Role Switcher"
        className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white/95 p-1.5 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.18)] backdrop-blur-md"
      >
        <div className="hidden items-center gap-1.5 pl-3 pr-2 sm:flex">
          <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Demo Role
          </span>
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              connected ? 'bg-[#10B981]' : 'bg-amber-400'
            )}
            title={connected ? 'Real-time sync connected' : 'Polling sync'}
          />
        </div>

        <div className="flex items-center gap-1">
          {ROLES.map((role) => {
            const isActive = role.match(pathname);
            const Icon = role.icon;
            const badgeCount =
              role.id === 'technician'
                ? pendingJobsCount
                : role.id === 'admin'
                ? pendingKycCount
                : 0;

            return (
              <Link
                key={role.id}
                href={role.href}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm',
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="demoRolePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#2563EB] shadow-sm shadow-blue-600/25"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="relative z-10">{role.label}</span>
                {badgeCount > 0 && (
                  <span
                    className={cn(
                      'relative z-10 ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-100 text-amber-800'
                    )}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
