'use client';

import { motion } from 'framer-motion';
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
  onSelect: (categoryId: string | 'all') => void;
}

export function CategoryGrid({
  categories,
  selectedCategoryId,
  onSelect,
}: CategoryGridProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-500">
          Select Service Category
        </h2>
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
        <button
          type="button"
          onClick={() => onSelect('all')}
          className={cn(
            'relative flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-colors cursor-pointer',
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
            <Sparkles className="h-5 w-5 text-[#2563EB]" />
          </div>
          <div className="relative z-10 mt-3">
            <p className="font-heading text-sm font-bold text-slate-900">
              All Services
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Top pros near you</p>
          </div>
        </button>

        {categories.map((cat) => {
          const Icon = ICON_MAP[cat.icon] || Wrench;
          const isSelected = selectedCategoryId === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(isSelected ? 'all' : cat.id)}
              className={cn(
                'relative flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-colors cursor-pointer',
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
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#059669] tabular-nums">
                  ₹{cat.baseInspectionFee}
                </span>
              </div>
              <div className="relative z-10 mt-3">
                <p className="font-heading text-sm font-bold text-slate-900">
                  {cat.name}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  ETA ~{cat.avgEtaMinutes}m
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
