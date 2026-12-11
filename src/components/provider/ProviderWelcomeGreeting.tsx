'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Sun } from 'lucide-react';
import {
  getGreetingPeriod,
  getProviderGreetingName,
} from '@/lib/providerGreeting';

export function ProviderWelcomeGreeting({
  providerName,
}: {
  providerName?: string | null;
}) {
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    const updateDate = () => setCurrentDate(new Date());
    updateDate();
    const intervalId = window.setInterval(updateDate, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const name = getProviderGreetingName(providerName);
  const greeting = currentDate
    ? getGreetingPeriod(currentDate.getHours())
    : 'Welcome';
  const dateLabel = currentDate
    ? new Intl.DateTimeFormat(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(currentDate)
    : '';

  return (
    <section
      aria-labelledby="provider-welcome-title"
      className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2563EB]">
            <Sun aria-hidden="true" className="h-4 w-4" />
            <span>{greeting}</span>
          </div>
          <h1
            id="provider-welcome-title"
            className="mt-1 break-words font-heading text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Welcome, {name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            We are glad you are here. Manage your availability, review new service
            requests, and keep your customers informed from your dashboard.
          </p>
        </div>
        {dateLabel && (
          <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-sm font-medium text-slate-600 sm:self-center">
            <CalendarDays
              aria-hidden="true"
              className="h-4 w-4 text-[#2563EB]"
            />
            <time dateTime={currentDate?.toISOString()}>{dateLabel}</time>
          </div>
        )}
      </div>
    </section>
  );
}
