import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { LiveSyncProvider } from '@/hooks/useLiveSync';
import { TopNavbar } from '@/components/shared/TopNavbar';
import { DemoRoleSwitcher } from '@/components/shared/DemoRoleSwitcher';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-heading',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'FixTrust — Local Service & Repair Finder',
  description:
    'Transparent upfront inspection fees, verified local technicians, and real-time safety-OTP repair tracking.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakartaSans.variable}`}
    >
      <body className="min-h-screen bg-[#F8FAFC] text-slate-900 antialiased">
        <LiveSyncProvider>
          <a
            href="#main-content"
            className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-[100] focus-visible:rounded-xl focus-visible:bg-white focus-visible:px-4 focus-visible:py-3 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-[#1D4ED8] focus-visible:shadow-lg"
          >
            Skip to main content
          </a>
          <TopNavbar />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8"
          >
            {children}
          </main>
          <DemoRoleSwitcher />
        </LiveSyncProvider>
      </body>
    </html>
  );
}
