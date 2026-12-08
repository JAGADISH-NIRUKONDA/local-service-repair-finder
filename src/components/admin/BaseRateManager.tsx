'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { IndianRupee, Save } from 'lucide-react';
import { ServiceCategory } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface BaseRateManagerProps {
  categories: ServiceCategory[];
  onSaveRate: (
    categoryId: string,
    baseInspectionFee: number,
    standardServiceCharge: number
  ) => Promise<void>;
}

export function BaseRateManager({
  categories,
  onSaveRate,
}: BaseRateManagerProps) {
  const [drafts, setDrafts] = useState<
    Record<string, { inspection: string; service: string }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const next: Record<string, { inspection: string; service: string }> = {};
    for (const c of categories) {
      next[c.id] = {
        inspection: String(c.baseInspectionFee),
        service: String(c.standardServiceCharge),
      };
    }
    setDrafts(next);
  }, [categories]);

  const handleSave = async (cat: ServiceCategory) => {
    const draft = drafts[cat.id];
    if (!draft) return;
    setSavingId(cat.id);
    try {
      await onSaveRate(
        cat.id,
        Number(draft.inspection) || cat.baseInspectionFee,
        Number(draft.service) || cat.standardServiceCharge
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-4">
        <IndianRupee className="h-5 w-5 text-[#2563EB]" />
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Fixed Base-Rate Manager
          </h2>
          <p className="text-xs text-slate-500">
            Update platform-wide inspection & standard repair fees in real time
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {categories.map((cat) => {
          const draft = drafts[cat.id] ?? {
            inspection: String(cat.baseInspectionFee),
            service: String(cat.standardServiceCharge),
          };
          const changed =
            Number(draft.inspection) !== cat.baseInspectionFee ||
            Number(draft.service) !== cat.standardServiceCharge;

          return (
            <div
              key={cat.id}
              className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-heading text-sm font-bold text-slate-900">
                  {cat.name}
                </p>
                <p className="text-xs text-slate-500">
                  Inspection fee waived automatically if repair proceeds
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Inspection (₹)
                  </label>
                  <Input
                    type="number"
                    min={49}
                    value={draft.inspection}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [cat.id]: { ...draft, inspection: e.target.value },
                      }))
                    }
                    aria-label={`${cat.name} inspection fee`}
                    className="h-9 w-24 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Std Labor (₹)
                  </label>
                  <Input
                    type="number"
                    min={99}
                    value={draft.service}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [cat.id]: { ...draft, service: e.target.value },
                      }))
                    }
                    aria-label={`${cat.name} standard labor fee`}
                    className="h-9 w-24 tabular-nums"
                  />
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={!changed || savingId === cat.id}
                  onClick={() => handleSave(cat)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingId === cat.id ? 'Saving...' : 'Update'}</span>
                </motion.button>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
