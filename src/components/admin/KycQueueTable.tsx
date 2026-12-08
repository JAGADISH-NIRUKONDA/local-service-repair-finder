'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, FileBadge2, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { KycStatus, ServiceCategory, Technician } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface KycQueueTableProps {
  technicians: Technician[];
  categories: ServiceCategory[];
  onUpdateKyc: (technicianId: string, status: KycStatus) => Promise<void>;
}

export function KycQueueTable({
  technicians,
  categories,
  onUpdateKyc,
}: KycQueueTableProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const sorted = [...technicians].sort((a, b) => {
    if (a.kycStatus === 'PENDING' && b.kycStatus !== 'PENDING') return -1;
    if (a.kycStatus !== 'PENDING' && b.kycStatus === 'PENDING') return 1;
    return 0;
  });

  const handleAction = async (techId: string, status: KycStatus) => {
    setBusyId(techId);
    try {
      await onUpdateKyc(techId, status);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] p-5">
        <div className="flex items-center gap-2">
          <FileBadge2 className="h-5 w-5 text-[#2563EB]" />
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Technician KYC Verification Queue
            </h2>
            <p className="text-xs text-slate-500">
              Review government IDs & trade certificates before unlocking
              customer discovery
            </p>
          </div>
        </div>
        <Badge variant="amber" className="tabular-nums">
          {technicians.filter((t) => t.kycStatus === 'PENDING').length} pending
          review
        </Badge>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Technician</TableHead>
            <TableHead>Trade & Area</TableHead>
            <TableHead>ID & Certificate</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((tech) => {
            const catNames = tech.categoryIds
              .map((id) => categories.find((c) => c.id === id)?.name ?? id)
              .join(', ');
            const isPending = tech.kycStatus === 'PENDING';
            const busy = busyId === tech.id;

            return (
              <TableRow key={tech.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-heading text-xs font-bold text-white"
                      style={{ backgroundColor: tech.accentColor }}
                    >
                      {tech.avatarInitials}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {tech.name}
                      </p>
                      <p className="text-xs text-slate-500">{tech.phone}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <p className="text-xs font-semibold text-slate-800">
                    {catNames}
                  </p>
                  <p className="text-xs text-slate-500">{tech.area}</p>
                </TableCell>
                <TableCell>
                  <p className="font-mono text-xs font-semibold text-slate-800">
                    {tech.kycDocumentId}
                  </p>
                  <p className="text-xs text-slate-500">
                    {tech.kycCertificateName}
                  </p>
                </TableCell>
                <TableCell>
                  {tech.kycStatus === 'APPROVED' && (
                    <Badge variant="emerald">
                      <ShieldCheck className="h-3 w-3" />
                      Approved
                    </Badge>
                  )}
                  {tech.kycStatus === 'PENDING' && (
                    <Badge variant="amber">
                      <ShieldAlert className="h-3 w-3" />
                      Pending
                    </Badge>
                  )}
                  {tech.kycStatus === 'REJECTED' && (
                    <Badge variant="red">Rejected</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {isPending ? (
                    <div className="inline-flex items-center gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={busy}
                        onClick={() => handleAction(tech.id, 'APPROVED')}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#10B981] px-3 text-xs font-semibold text-white hover:bg-[#059669] disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={busy}
                        onClick={() => handleAction(tech.id, 'REJECTED')}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </motion.button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleAction(
                          tech.id,
                          tech.kycStatus === 'APPROVED' ? 'REJECTED' : 'APPROVED'
                        )
                      }
                      className="text-xs font-semibold text-slate-500 hover:text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {tech.kycStatus === 'APPROVED' ? 'Revoke' : 'Re-approve'}
                    </button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
