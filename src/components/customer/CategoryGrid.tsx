'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  Hammer,
  Refrigerator,
  Wind,
  Wrench,
  Zap,
  Sparkles,
} from 'lucide-react';
import { CategoryIconName, ServiceCategory } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const ICON_MAP: Record<CategoryIconName, React.ElementType> = {
  Wrench,
  Zap,
  Wind,
  Hammer,
  Refrigerator,
};

interface CategoryGridProps {
  categories: ServiceCategory[];
  selectedCategoryId: string | 'all';
  popularCategoryId: string | null;
  availableProviderCounts: Record<string, number>;
  onSelect: (categoryId: string | 'all') => void;
}

export function CategoryGrid({
  categories,
  selectedCategoryId,
  popularCategoryId,
  availableProviderCounts,
  onSelect,
}: CategoryGridProps) {
  const shouldReduceMotion = useReducedMotion();
  const availableCategoryCount = categories.filter(
    (category) => (availableProviderCounts[category.id] ?? 0) > 0
  ).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-500">
            Select Service Category
          </h2>
          <Badge
            variant="blue"
            aria-label={`${availableCategoryCount} categories with available technicians`}
            className="px-2 py-0.5 text-[10px] tabular-nums"
          >
            {availableCategoryCount}
          </Badge>
        </div>
        {selectedCategoryId !== 'all' && (
          <button
            type="button"
            onClick={() => onSelect('all')}
            className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Show all services
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <motion.button
          type="button"
          aria-pressed={selectedCategoryId === 'all'}
          onClick={() => onSelect('all')}
          whileHover={shouldReduceMotion === false ? { y: -2 } : undefined}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className={cn(
            'group relative flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-[box-shadow,border-color,background-color] duration-200 motion-reduce:transition-none hover:shadow-md cursor-pointer',
            selectedCategoryId === 'all'
              ? 'border-[#2563EB] bg-blue-50/40'
              : 'border-[#E2E8F0] bg-white hover:border-slate-300'
          )}
        >
          {selectedCategoryId === 'all' && (
            <motion.span
              layoutId="activeCategoryHighlight"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="absolute inset-0 rounded-2xl border-2 border-[#2563EB] bg-blue-50/40"
            />
          )}
          <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Sparkles className="h-5 w-5 text-[#2563EB] transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
          </div>
          <div className="relative z-10 mt-3">
            <p className="font-heading text-sm font-bold text-slate-900">
              All Services
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Top pros near you</p>
          </div>
        </motion.button>

        {categories.map((cat) => {
          const Icon = ICON_MAP[cat.icon] || Wrench;
          const isSelected = selectedCategoryId === cat.id;
          const isPopular = popularCategoryId === cat.id;
          const availableProviderCount = availableProviderCounts[cat.id] ?? 0;

          return (
            <motion.button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              title={cat.name}
              onClick={() => onSelect(isSelected ? 'all' : cat.id)}
              whileHover={shouldReduceMotion === false ? { y: -2 } : undefined}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              className={cn(
                'group relative flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-[box-shadow,border-color,background-color] duration-200 motion-reduce:transition-none hover:shadow-md cursor-pointer',
                isSelected
                  ? 'border-[#2563EB]'
                  : 'border-[#E2E8F0] bg-white hover:border-slate-300'
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId="activeCategoryHighlight"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-2xl border-2 border-[#2563EB] bg-blue-50/45"
                />
              )}
              <div className="relative z-10 flex w-full items-center justify-between">
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl transition-colors',
                    isSelected
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-100 text-slate-700'
                  )}
                >
                  <Icon className="h-5 w-5 transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#059669] tabular-nums">
                  ₹{cat.baseInspectionFee}
                </span>
              </div>
              <div className="relative z-10 mt-3">
                <p className="flex items-center gap-1.5 font-heading text-sm font-bold text-slate-900">
                  {cat.name}
                  {isPopular && (
                    <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700">
                      Popular
                    </span>
                  )}
                </p>
                <p className="mt-1 text-xs leading-4 text-slate-500">
                  {cat.description}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  ETA ~{cat.avgEtaMinutes}m
                </p>
                <p
                  className={cn(
                    'mt-1 text-[11px] font-medium',
                    availableProviderCount > 0
                      ? 'text-emerald-700'
                      : 'text-slate-400'
                  )}
                >
                  {availableProviderCount > 0
                    ? `${availableProviderCount} available`
                    : 'Unavailable now'}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
