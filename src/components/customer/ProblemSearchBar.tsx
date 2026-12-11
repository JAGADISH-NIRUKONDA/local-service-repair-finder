'use client';

import { Search, X } from 'lucide-react';

const QUICK_PROBLEMS = [
  'Tap leaking',
  'Fan not spinning',
  'AC not cooling',
  'Door hinge loose',
  'Washing machine not draining',
];

interface ProblemSearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function ProblemSearchBar({ value, onChange }: ProblemSearchBarProps) {
  const query = value.trim().toLowerCase();
  const suggestions = query
    ? QUICK_PROBLEMS.filter((problem) => {
        const normalizedProblem = problem.toLowerCase();
        return normalizedProblem.includes(query) && normalizedProblem !== query;
      }).slice(0, 3)
    : [];
  const visibleProblems =
    suggestions.length > 0 ? suggestions : QUICK_PROBLEMS;

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && value) onChange('');
          }}
          maxLength={100}
          placeholder='Describe your issue in plain words (e.g., "Tap leaking", "Fan not spinning")...'
          aria-label="Describe your repair problem"
          aria-describedby="problem-search-character-count"
          className="h-13 w-full rounded-2xl border border-[#E2E8F0] bg-white pl-12 pr-11 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 sm:text-base"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex justify-end">
        <span
          id="problem-search-character-count"
          aria-live="polite"
          aria-atomic="true"
          className="text-right text-[11px] font-medium text-slate-400 tabular-nums"
        >
          {value.length}/100
        </span>
      </div>

      <div
        role="group"
        aria-label={suggestions.length > 0 ? 'Search suggestions' : 'Common fixes'}
        className="flex flex-wrap items-center gap-2"
      >
        <span className="text-xs font-medium text-slate-500">
          {suggestions.length > 0 ? 'Suggestions:' : 'Common fixes:'}
        </span>
        {visibleProblems.map((sample) => {
          const active = value.toLowerCase() === sample.toLowerCase();
          return (
            <button
              key={sample}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? '' : sample)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-[#E2E8F0] bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {sample}
            </button>
          );
        })}
      </div>
    </div>
  );
}
