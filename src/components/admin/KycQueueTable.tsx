'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  FileBadge2,
  LoaderCircle,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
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
  const [busyAction, setBusyAction] = useState<{
    technicianId: string;
    status: KycStatus;
  } | null>(null);

  const sorted = [...technicians].sort((a, b) => {
    if (a.kycStatus === 'PENDING' && b.kycStatus !== 'PENDING') return -1;
    if (a.kycStatus !== 'PENDING' && b.kycStatus === 'PENDING') return 1;
    return 0;
  });

  const handleAction = async (techId: string, status: KycStatus) => {
    setBusyAction({ technicianId: techId, status });
    try {
      await onUpdateKyc(techId, status);
    } finally {
      setBusyAction(null);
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
            const busyStatus =
              busyAction?.technicianId === tech.id ? busyAction.status : null;
            const busy = busyStatus !== null;
            const approving = busyStatus === 'APPROVED';
            const rejecting = busyStatus === 'REJECTED';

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
                        {approving ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{approving ? 'Submitting...' : 'Approve'}</span>
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={busy}
                        onClick={() => handleAction(tech.id, 'REJECTED')}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                      >
                        {rejecting ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{rejecting ? 'Submitting...' : 'Reject'}</span>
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
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#2563EB] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      {busy ? (
                        <>
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          Submitting...
                        </>
                      ) : tech.kycStatus === 'APPROVED' ? (
                        'Revoke'
                      ) : (
                        'Re-approve'
                      )}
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
