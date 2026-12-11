'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Clock,
  ArrowLeftRight,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  Briefcase,
} from 'lucide-react';
import { ServiceCategory, Technician } from '@/lib/types';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';

const FAVORITE_PROVIDERS_STORAGE_KEY = 'fixtrust-favorite-providers';
const MAX_COMPARISON_PROVIDERS = 2;

interface ProviderListProps {
  technicians: Technician[];
  categories: ServiceCategory[];
  selectedCategoryId: string | 'all';
  onBook: (technician: Technician, category: ServiceCategory) => void;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function ProviderList({
  technicians,
  categories,
  selectedCategoryId,
  onBook,
}: ProviderListProps) {
  const [profileTechnician, setProfileTechnician] =
    useState<Technician | null>(null);
  const [favoriteProviderIds, setFavoriteProviderIds] = useState<string[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [comparisonProviders, setComparisonProviders] = useState<Technician[]>(
    []
  );
  const [comparisonOpen, setComparisonOpen] = useState(false);

  useEffect(() => {
    try {
      const savedFavorites = window.localStorage.getItem(
        FAVORITE_PROVIDERS_STORAGE_KEY
      );
      if (!savedFavorites) return;

      const parsed: unknown = JSON.parse(savedFavorites);
      if (Array.isArray(parsed)) {
        setFavoriteProviderIds([
          ...new Set(parsed.filter((id): id is string => typeof id === 'string')),
        ]);
      }
    } catch (error) {
      console.error('Failed to load favorite providers:', error);
    } finally {
      setFavoritesLoaded(true);
    }
  }, []);

  const toggleFavorite = (technicianId: string) => {
    const updatedFavorites = favoriteProviderIds.includes(technicianId)
      ? favoriteProviderIds.filter((id) => id !== technicianId)
      : [...favoriteProviderIds, technicianId];

    setFavoriteProviderIds(updatedFavorites);
    try {
      window.localStorage.setItem(
        FAVORITE_PROVIDERS_STORAGE_KEY,
        JSON.stringify(updatedFavorites)
      );
    } catch (error) {
      console.error('Failed to save favorite providers:', error);
    }
  };

  const getPrimaryCategory = (technician: Technician) =>
    (selectedCategoryId !== 'all'
      ? categories.find(
          (category) =>
            category.id === selectedCategoryId &&
            technician.categoryIds.includes(category.id)
        )
      : undefined) ||
    categories.find((category) => category.id === technician.categoryIds[0]) ||
    categories[0];

  const toggleComparison = (technician: Technician) => {
    setComparisonProviders((currentProviders) => {
      if (currentProviders.some((provider) => provider.id === technician.id)) {
        return currentProviders.filter((provider) => provider.id !== technician.id);
      }

      return currentProviders.length < MAX_COMPARISON_PROVIDERS
        ? [...currentProviders, technician]
        : currentProviders;
    });
  };

  const comparisonRows = [
    {
      label: 'Service',
      values: comparisonProviders.map(
        (technician) => getPrimaryCategory(technician).name
      ),
    },
    {
      label: 'Rating',
      values: comparisonProviders.map(
        (technician) => `${technician.rating.toFixed(1)} / 5`
      ),
    },
    {
      label: 'Completed jobs',
      values: comparisonProviders.map((technician) =>
        technician.completedJobs.toString()
      ),
    },
    {
      label: 'Distance',
      values: comparisonProviders.map(
        (technician) => `${technician.distanceKm.toFixed(1)} km away`
      ),
    },
    {
      label: 'Estimated arrival',
      values: comparisonProviders.map(
        (technician) => `${technician.etaMinutes} minutes`
      ),
    },
    {
      label: 'Availability',
      values: comparisonProviders.map((technician) =>
        technician.isOnline ? 'Available' : 'Offline'
      ),
    },
    {
      label: 'Inspection fee',
      values: comparisonProviders.map(
        (technician) =>
          `₹${getPrimaryCategory(technician).baseInspectionFee} (waived if repaired)`
      ),
    },
    {
      label: 'Service charge',
      values: comparisonProviders.map(
        (technician) =>
          `₹${getPrimaryCategory(technician).standardServiceCharge} if repaired`
      ),
    },
  ];

  if (technicians.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="font-heading text-base font-bold text-slate-900">
          No matching verified technicians found
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Try clearing your search filter or choosing another service category.
        </p>
      </Card>
    );
  }

  return (
    <>
      {comparisonProviders.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3">
          <p
            className="text-sm font-medium text-slate-700"
            aria-live="polite"
          >
            {comparisonProviders.length} of {MAX_COMPARISON_PROVIDERS} providers
            selected
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setComparisonOpen(true)}
              disabled={comparisonProviders.length !== MAX_COMPARISON_PROVIDERS}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              Compare selected
            </button>
            <button
              type="button"
              onClick={() => setComparisonProviders([])}
              className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </div>
      )}
      <motion.div
        key={`${selectedCategoryId}-${technicians.map((t) => t.id).join(',')}`}
        variants={listVariants}
        initial="hidden"
        animate="visible"
        className="grid gap-4 md:grid-cols-2"
      >
      {technicians.map((tech) => {
        const primaryCategory = getPrimaryCategory(tech);
        const isFavorite = favoriteProviderIds.includes(tech.id);
        const isSelectedForComparison = comparisonProviders.some(
          (provider) => provider.id === tech.id
        );
        const comparisonLimitReached =
          comparisonProviders.length >= MAX_COMPARISON_PROVIDERS &&
          !isSelectedForComparison;

        return (
          <motion.div key={tech.id} variants={itemVariants}>
            <Card className="flex h-full flex-col justify-between p-5 transition-shadow hover:shadow-md">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-heading text-sm font-bold text-white shadow-xs"
                      style={{ backgroundColor: tech.accentColor }}
                    >
                      {tech.avatarInitials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          {tech.name}
                        </h3>
                        <Badge variant="emerald" className="gap-1 px-2 py-0.5">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verified
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-slate-500">
                        {tech.specialty}
                      </p>
                      {tech.kycCertificateName && (
                        <p
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700"
                          title={tech.kycCertificateName}
                        >
                          <ShieldCheck
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="line-clamp-1">
                            {tech.kycCertificateName}
                          </span>
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600 tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                          {tech.rating.toFixed(1)}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                          {tech.completedJobs} jobs
                        </span>
                        <span
                          className="inline-flex items-center gap-1 text-slate-700"
                          aria-label={`Distance: ${tech.distanceKm.toFixed(1)} km away`}
                        >
                          <MapPin
                            className="h-3.5 w-3.5 text-[#2563EB]"
                            aria-hidden="true"
                          />
                          <AnimatedNumber
                            value={tech.distanceKm}
                            decimals={1}
                            suffix=" km away"
                          />
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {tech.etaMinutes} min
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={tech.isOnline ? 'emerald' : 'slate'}>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          tech.isOnline ? 'bg-[#10B981]' : 'bg-slate-400'
                        }`}
                      />
                      {tech.isOnline ? 'Available' : 'Offline'}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(tech.id)}
                      disabled={!favoritesLoaded}
                      aria-pressed={isFavorite}
                      aria-label={
                        isFavorite
                          ? `Remove ${tech.name} from favorites`
                          : `Add ${tech.name} to favorites`
                      }
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-500 transition-colors hover:border-rose-200 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isFavorite ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {/* Transparent Upfront Fee Box */}
                <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-slate-50/80 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {primaryCategory.name} inspection fee
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#059669]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Waived if repair proceeds
                      </p>
                    </div>
                    <p className="font-heading text-xl font-extrabold text-slate-900">
                      <AnimatedNumber
                        value={primaryCategory.baseInspectionFee}
                        prefix="₹"
                      />
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Standard service charge
                      </p>
                      <p className="text-[11px] text-slate-500">
                        If repair proceeds
                      </p>
                    </div>
                    <p className="text-sm font-bold tabular-nums text-slate-900">
                      ₹{primaryCategory.standardServiceCharge}
                    </p>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Spare parts and platform charges may apply.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <span className="truncate text-xs text-slate-500">
                  Serves {tech.area}
                </span>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setProfileTechnician(tech)}
                    aria-label={`View profile for ${tech.name}`}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
                  >
                    View profile
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleComparison(tech)}
                    disabled={comparisonLimitReached}
                    aria-pressed={isSelectedForComparison}
                    aria-label={
                      isSelectedForComparison
                        ? `Remove ${tech.name} from comparison`
                        : `Add ${tech.name} to comparison`
                    }
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                    {isSelectedForComparison ? 'Remove' : 'Compare'}
                  </button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    disabled={!tech.isOnline}
                    onClick={() => onBook(tech, primaryCategory)}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                  >
                    {tech.isOnline ? 'Book in 2 Taps' : 'Currently Offline'}
                  </motion.button>
                </div>
              </div>
            </Card>
          </motion.div>
        );
      })}
      </motion.div>
      <Dialog
        open={Boolean(profileTechnician)}
        onClose={() => setProfileTechnician(null)}
        title={profileTechnician?.name}
        subtitle={profileTechnician?.specialty}
      >
        {profileTechnician && (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-slate-500">Rating</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {profileTechnician.rating.toFixed(1)} / 5
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500">
                Completed jobs
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {profileTechnician.completedJobs}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500">Distance</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {profileTechnician.distanceKm.toFixed(1)} km
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-500">
                Estimated arrival
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                About {profileTechnician.etaMinutes} minutes
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-slate-500">
                Service areas
              </dt>
              <dd className="mt-1 text-sm text-slate-900">
                {profileTechnician.serviceAreas?.length
                  ? profileTechnician.serviceAreas
                      .map((area) =>
                        [area.locality, area.city, area.postalCode]
                          .filter(Boolean)
                          .join(', ')
                      )
                      .join(' • ')
                  : profileTechnician.area}
              </dd>
            </div>
          </dl>
        )}
      </Dialog>
      <Dialog
        open={comparisonOpen}
        onClose={() => setComparisonOpen(false)}
        title="Compare providers"
        subtitle="Review their service, pricing, and availability side by side."
      >
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[420px] text-left text-xs"
            aria-label="Provider comparison"
          >
            <thead>
              <tr className="border-b border-slate-200">
                <th scope="col" className="pb-3 pr-3 font-semibold text-slate-500">
                  Details
                </th>
                {comparisonProviders.map((technician) => (
                  <th
                    key={technician.id}
                    scope="col"
                    className="pb-3 px-3 font-heading text-sm font-bold text-slate-900"
                  >
                    {technician.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.label} className="border-b border-slate-100">
                  <th
                    scope="row"
                    className="py-3 pr-3 font-medium text-slate-500"
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td
                      key={comparisonProviders[index].id}
                      className="py-3 px-3 font-semibold text-slate-900"
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Dialog>
    </>
  );
}
