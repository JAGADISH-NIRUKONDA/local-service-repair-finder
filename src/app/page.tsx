'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Clock,
  Smile,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLiveSync } from '@/hooks/useLiveSync';
import { ServiceCategory, Technician } from '@/lib/types';
import { CategoryGrid } from '@/components/customer/CategoryGrid';
import { ProblemSearchBar } from '@/components/customer/ProblemSearchBar';
import { ProviderList } from '@/components/customer/ProviderList';
import { BookingModal } from '@/components/customer/BookingModal';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { matchesServiceAreaQuery } from '@/lib/providerServiceAreas';
import { isTechnicianAvailable } from '@/lib/providerAvailability';

const KEYWORD_CATEGORY_MAP: Record<string, string[]> = {
  plumber: ['tap', 'leak', 'pipe', 'sink', 'drain', 'flush', 'toilet', 'water', 'plumb'],
  electrician: ['fan', 'mcb', 'switch', 'spark', 'wire', 'socket', 'light', 'power', 'electric'],
  'ac-repair': ['ac', 'cooling', 'cool', 'air', 'gas', 'split', 'compressor', 'hvac'],
  carpenter: ['door', 'hinge', 'lock', 'drawer', 'cupboard', 'wood', 'bed', 'latch', 'carpenter'],
  'appliance-fix': ['washing', 'fridge', 'refrigerator', 'microwave', 'geyser', 'ro', 'machine', 'appliance'],
};

const EMPTY_CATEGORIES: ServiceCategory[] = [];
const EMPTY_TECHNICIANS: Technician[] = [];
const RECENT_CATEGORIES_STORAGE_KEY = 'fixtrust-recent-categories';
type ProviderSortOption = 'recommended' | 'rating' | 'distance' | 'eta';

export default function CustomerDiscoveryPage() {
  const { snapshot, loading } = useLiveSync();
  const [timeGreeting, setTimeGreeting] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | 'all'>('all');
  const [recentCategoryIds, setRecentCategoryIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [minimumRating, setMinimumRating] = useState<number | null>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [maxInspectionFee, setMaxInspectionFee] = useState<number | null>(null);
  const [providerSort, setProviderSort] =
    useState<ProviderSortOption>('recommended');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [bookingTarget, setBookingTarget] = useState<{
    technician: Technician;
    category: ServiceCategory;
  } | null>(null);

  const categories = snapshot?.categories ?? EMPTY_CATEGORIES;
  const allTechnicians = snapshot?.technicians ?? EMPTY_TECHNICIANS;
  const bookings = snapshot?.bookings ?? [];
  const availableProviderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allTechnicians.forEach((technician) => {
      if (
        technician.kycStatus !== 'APPROVED' ||
        !isTechnicianAvailable(technician)
      ) {
        return;
      }
      technician.categoryIds.forEach((categoryId) => {
        counts[categoryId] = (counts[categoryId] ?? 0) + 1;
      });
    });
    return counts;
  }, [allTechnicians]);

const completedBookingCount = bookings.filter(
    (booking) => booking.status === 'COMPLETED'
  ).length;

  const activeBookingCount = bookings.filter(
    (booking) => booking.status !== 'COMPLETED' && booking.status !== 'DECLINED'
  ).length;

  const inspectionFeeOptions = useMemo(
    () =>
      [...new Set(categories.map((category) => category.baseInspectionFee))].sort(
        (a, b) => a - b
      ),
    [categories]
  );

  const selectCategory = (categoryId: string | 'all') => {
    setSelectedCategoryId(categoryId);
    if (categoryId === 'all') return;

    const updatedIds = [
      categoryId,
      ...recentCategoryIds.filter((id) => id !== categoryId),
    ].slice(0, 3);
    setRecentCategoryIds(updatedIds);

    try {
      window.localStorage.setItem(
        RECENT_CATEGORIES_STORAGE_KEY,
        updatedIds.join(',')
      );
    } catch (error) {
      console.error('Failed to save recently viewed categories:', error);
    }
  };

  const recentCategories = useMemo(
    () =>
      recentCategoryIds
        .map((id) => categories.find((category) => category.id === id))
        .filter((category): category is ServiceCategory => category !== undefined),
    [categories, recentCategoryIds]
  );


  const popularCategoryId = useMemo(() => {
    const bookingCounts = new Map<string, number>();
    bookings.forEach((booking) => {
      if (booking.status !== 'DECLINED') {
        bookingCounts.set(
          booking.categoryId,
          (bookingCounts.get(booking.categoryId) ?? 0) + 1
        );
      }
    });

    return categories.reduce<string | null>((popularId, category) => {
      const currentCount = bookingCounts.get(category.id) ?? 0;
      const popularCount = popularId ? bookingCounts.get(popularId) ?? 0 : 0;
      return currentCount > popularCount ? category.id : popularId;
    }, null);
  }, [bookings, categories]);

  const recentBookings = [...bookings]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

  const upcomingBookings = bookings
    .filter((booking) =>
      ['BOOKED', 'ASSIGNED', 'ON_THE_WAY'].includes(booking.status)
    )
    .sort((a, b) => {
      const dateOrder = (a.scheduledDate ?? '').localeCompare(b.scheduledDate ?? '');
      return dateOrder || (a.scheduledStartTime ?? '').localeCompare(b.scheduledStartTime ?? '');
    });

  useEffect(() => {
    const updateVisibility = () => {
      const shouldShow = window.scrollY > 400;
      setShowBackToTop((current) =>
        current === shouldShow ? current : shouldShow
      );
    };

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours();
      setTimeGreeting(
        hour < 5 || hour >= 17
          ? 'Good Evening'
          : hour < 12
          ? 'Good Morning'
          : 'Good Afternoon'
      );
    };

    updateGreeting();
    const interval = window.setInterval(updateGreeting, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      const savedIds = window.localStorage.getItem(
        RECENT_CATEGORIES_STORAGE_KEY
      );
      if (savedIds) {
        setRecentCategoryIds(
          [...new Set(savedIds.split(',').filter(Boolean))].slice(0, 3)
        );
      }
    } catch (error) {
      console.error('Failed to load recently viewed categories:', error);
    }
  }, []);

  const matchedCategoryFromSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;

    for (const cat of categories) {
      if (
        cat.name.toLowerCase().includes(q) ||
        cat.sampleProblems.some(
          (problem) =>
            problem.toLowerCase().includes(q) ||
            q.includes(problem.toLowerCase())
        )
      ) {
        return cat.id;
      }

      const keywords = KEYWORD_CATEGORY_MAP[cat.id] || [];
      if (keywords.some((keyword) => q.includes(keyword))) {
        return cat.id;
      }
    }

    return null;
  }, [searchQuery, categories]);

  const effectiveCategoryId =
    selectedCategoryId !== 'all'
      ? selectedCategoryId
      : matchedCategoryFromSearch ?? 'all';

  const verifiedTechnicians = useMemo(() => {
    const approved = allTechnicians.filter((tech) => tech.kycStatus === 'APPROVED');
    const q = searchQuery.trim().toLowerCase();
    const location = locationQuery.trim().toLowerCase();

    return approved
      .filter((tech) => {
        if (effectiveCategoryId !== 'all') {
          return tech.categoryIds.includes(effectiveCategoryId);
        }
        return true;
      })
      .filter((tech) => {
        if (!q || matchedCategoryFromSearch) return true;
        return (
          tech.name.toLowerCase().includes(q) ||
          tech.specialty.toLowerCase().includes(q) ||
          tech.area.toLowerCase().includes(q) ||
          tech.serviceAreas?.some((area) => matchesServiceAreaQuery(area, q))
        );
      })
      .filter((tech) => minimumRating === null || tech.rating >= minimumRating)
      .filter((tech) => {
        if (!location) return true;
        return (
          tech.area.toLowerCase().includes(location) ||
          tech.serviceAreas?.some((area) =>
            matchesServiceAreaQuery(area, location)
          )
        );
      })
      .filter((tech) => {
        if (maxInspectionFee === null) return true;
        const feeCategory =
          (selectedCategoryId !== 'all'
            ? categories.find((category) => category.id === selectedCategoryId)
            : undefined) ||
          categories.find((category) => category.id === tech.categoryIds[0]) ||
          categories[0];
        return !feeCategory || feeCategory.baseInspectionFee <= maxInspectionFee;
      })
      .filter((tech) => !availableOnly || isTechnicianAvailable(tech))
      .sort((a, b) => {
        if (providerSort === 'rating') {
          return b.rating - a.rating || a.distanceKm - b.distanceKm;
        }
        if (providerSort === 'distance') {
          return a.distanceKm - b.distanceKm;
        }
        if (providerSort === 'eta') {
          return a.etaMinutes - b.etaMinutes || a.distanceKm - b.distanceKm;
        }
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return a.distanceKm - b.distanceKm;
      });
  }, [
    allTechnicians,
    categories,
    effectiveCategoryId,
    locationQuery,
    maxInspectionFee,
    providerSort,
    availableOnly,
    selectedCategoryId,
    minimumRating,
    searchQuery,
    matchedCategoryFromSearch,
  ]);

  const recommendedCategories = useMemo(() => {
    const availableTechnicians = allTechnicians.filter(
      (technician) => technician.kycStatus === 'APPROVED' && isTechnicianAvailable(technician)
    );

    return categories
      .map((category) => {
        const providers = availableTechnicians.filter((technician) =>
          technician.categoryIds.includes(category.id)
        );
        const averageRating = providers.length
          ? providers.reduce((total, provider) => total + provider.rating, 0) /
            providers.length
          : 0;
        return { category, providers, averageRating };
      })
      .filter(({ providers }) => providers.length > 0)
      .sort(
        (a, b) =>
          b.averageRating - a.averageRating ||
          b.providers.length - a.providers.length
      )
      .slice(0, 3);
  }, [allTechnicians, categories]);

  const matchedCategoryObj = categories.find(
    (category) => category.id === effectiveCategoryId
  );

  const hasActiveFilters = Boolean(
    selectedCategoryId !== 'all' ||
      searchQuery.trim() ||
      minimumRating !== null ||
      locationQuery.trim() ||
      maxInspectionFee !== null ||
      availableOnly
  );

  const clearFilters = () => {
    setSelectedCategoryId('all');
    setSearchQuery('');
    setMinimumRating(null);
    setLocationQuery('');
    setMaxInspectionFee(null);
    setAvailableOnly(false);
  };

  if (loading && !snapshot) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-3xl border border-[#E2E8F0] bg-white" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2563EB] sm:text-base">
              <Smile
                className="h-4 w-4 shrink-0 text-[#10B981] sm:h-5 sm:w-5"
                aria-hidden="true"
              />
              <p>{timeGreeting ?? 'Welcome'}</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#059669]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Upfront Fixed Inspection Fees • Waived if Repaired</span>
            </div>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Trusted home repairs with zero price surprises.
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Pick a verified local technician nearby, see the exact base
              inspection fee upfront, and verify arrival with a 4-digit Safety
              Start OTP.
            </p>
            <Button
              type="button"
              size="sm"
              className="mt-1"
              onClick={() => {
                const categoriesSection =
                  document.getElementById('service-categories');
                if (!categoriesSection) return;

                categoriesSection.scrollIntoView({
                  behavior: window.matchMedia(
                    '(prefers-reduced-motion: reduce)'
                  ).matches
                    ? 'auto'
                    : 'smooth',
                  block: 'start',
                });
              }}
              aria-label="Explore service categories"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
              Explore Services
            </Button>
          </div>

          <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-600">
            <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50 px-4 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Avg Arrival
              </p>
              <p className="font-heading text-base font-bold text-slate-900 tabular-nums">
                {snapshot?.metrics.avgResponseMinutes ?? 14} mins
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50 px-4 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Verified Pros
              </p>
              <p className="font-heading text-base font-bold text-[#10B981] tabular-nums">
                {snapshot?.metrics.verifiedTechnicians ?? 4} Nearby
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50 px-4 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Completed Platform Bookings
              </p>
              <p className="font-heading text-base font-bold text-slate-900 tabular-nums">
                {completedBookingCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50 px-4 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Platform Bookings
              </p>
              <p className="font-heading text-base font-bold text-slate-900 tabular-nums">
                {bookings.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-slate-50 px-4 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Active Platform Bookings
              </p>
              <p className="font-heading text-base font-bold text-slate-900 tabular-nums">
                {activeBookingCount}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <ProblemSearchBar value={searchQuery} onChange={setSearchQuery} />
        </div>
      </section>

      {recommendedCategories.length > 0 && (
        <section aria-labelledby="recommended-services-title" className="space-y-3">
          <div>
            <h2
              id="recommended-services-title"
              className="font-heading text-lg font-bold text-slate-900"
            >
              Recommended Services
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Top-rated categories with verified technicians available now.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {recommendedCategories.map(({ category, providers }) => {
              const isSelected = selectedCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => selectCategory(isSelected ? 'all' : category.id)}
                  className={`rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 ${
                    isSelected
                      ? 'border-[#2563EB] bg-blue-50'
                      : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                  }`}
                >
                  <span className="block font-heading text-sm font-bold text-slate-900">
                    {category.name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {providers.length} verified{' '}
                    {providers.length === 1 ? 'technician' : 'technicians'} online
                  </span>
                  <span className="mt-2 block text-xs font-semibold text-[#2563EB]">
                    Inspection from ₹{category.baseInspectionFee}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {categories.some((category) => category.feeWaivedOnRepair) && (
        <section aria-label="Current promotion">
          <Card className="flex items-start gap-3 border-emerald-200 bg-gradient-to-r from-emerald-50 to-blue-50 p-4 sm:p-5">
            <Sparkles
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-slate-900">
                Inspection fee waived on eligible repairs
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Proceed with an eligible repair after inspection to have its
                inspection fee waived. Check service details for applicable terms.
              </p>
            </div>
          </Card>
        </section>
      )}

      <section aria-label="Upcoming booking summary">
        <Card className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Upcoming Platform Bookings
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {upcomingBookings.length} scheduled
            </p>
          </div>
          <p className="text-sm font-semibold text-[#2563EB]">
            {upcomingBookings.length > 0
              ? `Next slot: ${upcomingBookings[0].scheduledSlot}`
              : 'No upcoming bookings'}
          </p>
        </Card>
      </section>

      {recentCategories.length > 0 && (
        <section aria-labelledby="recent-categories-title" className="space-y-3">
          <h2
            id="recent-categories-title"
            className="font-heading text-base font-bold text-slate-900"
          >
            Recently Viewed Categories
          </h2>
          <div className="flex flex-wrap gap-2">
            {recentCategories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => selectCategory(category.id)}
                className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#2563EB] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
              >
                {category.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Visual Category Grid */}
      <div id="service-categories" className="scroll-mt-24">
        <CategoryGrid
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          popularCategoryId={popularCategoryId}
          availableProviderCounts={availableProviderCounts}
          onSelect={setSelectedCategoryId}

onSelect={selectCategory}

        />
      </div>

      {matchedCategoryObj && matchedCategoryObj.sampleProblems.length > 0 && (
        <section
          aria-labelledby="category-issues-title"
          className="space-y-2"
        >
          <h3
            id="category-issues-title"
            className="text-sm font-semibold text-slate-700"
          >
            Browse {matchedCategoryObj.name} issues
          </h3>
          <div className="flex flex-wrap gap-2">
            {matchedCategoryObj.sampleProblems.map((problem) => {
              const isSelected =
                searchQuery.toLowerCase() === problem.toLowerCase();
              return (
                <button
                  key={problem}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSearchQuery(isSelected ? '' : problem)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 ${
                    isSelected
                      ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                      : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {problem}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Provider Discovery List */}
      <section className="space-y-4">
        <label className="block max-w-sm text-xs font-semibold text-slate-600">
          Minimum rating
          <select
            value={minimumRating ?? ''}
            onChange={(event) =>
              setMinimumRating(
                event.target.value ? Number(event.target.value) : null
              )
            }
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
          >
            <option value="">Any rating</option>
            <option value="3">3 stars and up</option>
            <option value="4">4 stars and up</option>
            <option value="4.5">4.5 stars and up</option>
          </select>
        </label>
        <div className="grid gap-3 sm:max-w-2xl sm:grid-cols-2">
          <label
            htmlFor="provider-location-filter"
            className="block text-xs font-semibold text-slate-600"
          >
            Filter by location
            <input
              id="provider-location-filter"
              type="search"
              value={locationQuery}
              onChange={(event) => setLocationQuery(event.target.value)}
              maxLength={100}
              placeholder="City, locality, or postal code"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
            />
          </label>
          <label
            htmlFor="provider-price-filter"
            className="block text-xs font-semibold text-slate-600"
          >
            Maximum inspection fee
            <select
              id="provider-price-filter"
              value={maxInspectionFee ?? ''}
              onChange={(event) =>
                setMaxInspectionFee(
                  event.target.value ? Number(event.target.value) : null
                )
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
            >
              <option value="">Any price</option>
              {inspectionFeeOptions.map((fee) => (
                <option key={fee} value={fee}>
                  Up to ₹{fee}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label
          htmlFor="provider-sort"
          className="block max-w-sm text-xs font-semibold text-slate-600"
        >
          Sort providers
          <select
            id="provider-sort"
            value={providerSort}
            onChange={(event) => {
              const value = event.target.value;
              if (
                value === 'recommended' ||
                value === 'rating' ||
                value === 'distance' ||
                value === 'eta'
              ) {
                setProviderSort(value);
              }
            }}
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10"
          >
            <option value="recommended">Recommended</option>
            <option value="rating">Highest rated</option>
            <option value="distance">Nearest</option>
            <option value="eta">Fastest arrival</option>
          </select>
        </label>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(event) => setAvailableOnly(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
          />
          Only show technicians available now
        </label>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {verifiedTechnicians.length} matching service{' '}
          {verifiedTechnicians.length === 1 ? 'provider' : 'providers'} found.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="font-heading text-lg font-bold text-slate-900 sm:text-xl">
              {matchedCategoryObj
                ? `Verified ${matchedCategoryObj.name}s Nearby`
                : 'Available Verified Technicians'}
            </h2>
            <Badge variant="blue" className="tabular-nums">
              {verifiedTechnicians.length}{' '}
              {verifiedTechnicians.length === 1 ? 'provider' : 'providers'} found
            </Badge>
          </div>

          {matchedCategoryFromSearch && selectedCategoryId === 'all' && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-[#2563EB]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Auto-matched <strong>{matchedCategoryObj?.name}</strong> from
                your problem
              </span>
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-[#2563EB] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            >
              Clear filters
            </button>
          )}
        </div>

        {verifiedTechnicians.length === 0 ? (
          <Card
            role="status"
            aria-live="polite"
            className="p-8 text-center"
          >
            <p className="font-heading text-base font-bold text-slate-900">
              {searchQuery.trim()
                ? `No providers found for "${searchQuery.trim()}"`
                : 'No providers match these filters'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try a different repair description or adjust your filters.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="mt-4"
              >
                Clear filters
              </Button>
            )}
          </Card>
        ) : (
          <ProviderList
            technicians={verifiedTechnicians}
            categories={categories}
            selectedCategoryId={effectiveCategoryId}
            onBook={(technician, category) =>
              setBookingTarget({ technician, category })
            }
          />
        )}
      </section>

      {/* Active & Recent Bookings Strip */}
      {bookings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-slate-900">
              Recent Platform Booking Activity
            </h2>
            <span className="text-xs text-slate-500">
              Click any booking to view real-time progress & OTP
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {recentBookings.map((booking) => {
              const cat = categories.find(
                (category) => category.id === booking.categoryId
              );
              const tech = allTechnicians.find(
                (technician) => technician.id === booking.technicianId
              );
              const isCompleted = booking.status === 'COMPLETED';

              return (
                <Link key={booking.id} href={`/bookings/${booking.id}`}>
                  <Card className="flex items-center justify-between gap-4 p-4 transition-all hover:border-[#2563EB]/50 hover:shadow-sm">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-xs font-bold text-[#2563EB] tabular-nums">
                          {booking.id}
                        </span>
                        <Badge
                          variant={
                            isCompleted
                              ? 'emerald'
                              : booking.status === 'DECLINED'
                              ? 'red'
                              : 'amber'
                          }
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {booking.status.replaceAll('_', ' ')}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                        {booking.problemSummary}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {cat?.name} • {tech?.name ?? 'Assigning'} •{' '}
                        {booking.scheduledSlot}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Scheduled date: {formatScheduledDate(booking.scheduledDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-heading text-sm font-bold text-slate-900 tabular-nums">
                        ₹{booking.pricing.totalAmount}
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <BookingModal
        open={Boolean(bookingTarget)}
        onClose={() => setBookingTarget(null)}
        technician={bookingTarget?.technician ?? null}
        category={bookingTarget?.category ?? null}
        initialProblem={searchQuery}
      />

      {showBackToTop && (
        <button
          type="button"
          aria-label="Back to top"
          title="Back to top"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                .matches
                ? 'auto'
                : 'smooth',
            })
          }
          className="fixed bottom-24 right-4 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-blue-200 bg-white text-[#2563EB] shadow-md transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 motion-reduce:transition-none sm:right-6"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function formatScheduledDate(value?: string): string {
  if (!value) return 'Date not provided';

  const date = new Date(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return 'Date unavailable';
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}