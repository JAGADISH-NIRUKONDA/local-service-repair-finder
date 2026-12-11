'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AppSnapshot,
  Booking,
  KycStatus,
  ProviderHoliday,
  ProviderServiceArea,
} from '@/lib/types';
import type { WeeklyWorkingHours } from '@/lib/types';

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'error';
}

interface LiveSyncContextValue {
  snapshot: AppSnapshot | null;
  snapshotError: string | null;
  loading: boolean;
  connected: boolean;
  activeTechnicianId: string;
  setActiveTechnicianId: (id: string) => void;
  refresh: () => Promise<void>;
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
  createBooking: (payload: {
    customerName?: string;
    customerPhone?: string;
    categoryId: string;
    technicianId: string;
    problemSummary: string;
    scheduledSlot: string;
    scheduledDate: string;
    scheduledStartTime: string;
    scheduledEndTime: string;
    address: string;
    landmark?: string;
  }) => Promise<Booking>;
  updateBookingAction: (
    bookingId: string,
    payload: {
      action:
        | 'ACCEPT'
        | 'DECLINE'
        | 'ON_THE_WAY'
        | 'ARRIVE'
        | 'VERIFY_OTP'
        | 'UPDATE_PROGRESS'
        | 'COMPLETE'
        | 'UPDATE_PARTS'
        | 'REQUEST_RESCHEDULE'
        | 'RESPOND_RESCHEDULE';
      otp?: string;
      progressNote?: string;
      sparePartsCost?: number;
      sparePartsNote?: string;
      technicianId?: string;
      declineReason?: string;
      rescheduleDate?: string;
      rescheduleStartTime?: string;
      rescheduleEndTime?: string;
      rescheduleRequestId?: string;
      rescheduleDecision?: 'APPROVE' | 'REJECT';
    }
  ) => Promise<Booking>;
  toggleTechnicianOnline: (technicianId: string, isOnline: boolean) => Promise<void>;
  updateTechnicianAvailability: (input: {
    technicianId: string;
    isOnline: boolean;
    unavailableFrom: string | null;
    unavailableUntil: string | null;
    unavailabilityReason: string;
  }) => Promise<void>;
  updateTechnicianWorkingHours: (technicianId: string, workingHours: WeeklyWorkingHours) => Promise<void>;
  updateTechnicianHolidays: (technicianId: string, holidays: ProviderHoliday[]) => Promise<void>;
  updateTechnicianServiceAreas: (technicianId: string, serviceAreas: ProviderServiceArea[]) => Promise<void>;
  updateTechnicianJobCapacity: (technicianId: string, capacity: number) => Promise<void>;
  updateTechnicianKyc: (technicianId: string, kycStatus: KycStatus) => Promise<void>;
  updateCategoryRate: (
    categoryId: string,
    baseInspectionFee: number,
    standardServiceCharge?: number
  ) => Promise<void>;
  resolveDispute: (disputeId: string, status: 'RESOLVED' | 'REFUNDED') => Promise<void>;
}

const LiveSyncContext = createContext<LiveSyncContextValue | null>(null);

export function LiveSyncProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [activeTechnicianId, setActiveTechnicianId] = useState('tech-vikram');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const toastTimeoutsRef = useRef(new Map<string, number>());

  const dismissToast = useCallback((id: string) => {
    const timeout = toastTimeoutsRef.current.get(id);
    if (timeout !== undefined) {
      window.clearTimeout(timeout);
      toastTimeoutsRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    const timeout = window.setTimeout(
      () => dismissToast(id),
      toast.variant === 'success' ? 4000 : 3800
    );
    toastTimeoutsRef.current.set(id, timeout);
  }, [dismissToast]);

  useEffect(
    () => () => {
      toastTimeoutsRef.current.forEach((timeout) => window.clearTimeout(timeout));
      toastTimeoutsRef.current.clear();
    },
    []
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Dashboard refresh failed (${res.status}).`);
      const data = (await res.json()) as AppSnapshot;
      setSnapshot(data);
      setSnapshotError(null);
    } catch (err) {
      setSnapshotError(err instanceof Error ? err.message : 'Dashboard refresh failed.');
      console.error('Failed to fetch snapshot:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const broadcastSync = useCallback(() => {
    try {
      channelRef.current?.postMessage({ type: 'sync', ts: Date.now() });
    } catch {
      // BroadcastChannel unavailable
    }
  }, []);

  useEffect(() => {
    void refresh();

    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('fixtrust-live-sync');
      ch.onmessage = () => {
        void refresh();
      };
      channelRef.current = ch;
    }

    const eventSource = new EventSource('/api/events');
    eventSource.addEventListener('connected', () => {
      setConnected(true);
    });
    eventSource.addEventListener('sync', () => {
      void refresh();
    });
    eventSource.onerror = () => {
      setConnected(false);
    };

    const fallbackInterval = setInterval(() => {
      void refresh();
    }, 8000);

    return () => {
      eventSource.close();
      channelRef.current?.close();
      clearInterval(fallbackInterval);
    };
  }, [refresh]);

  const createBooking = useCallback(
    async (payload: {
      customerName?: string;
      customerPhone?: string;
      categoryId: string;
      technicianId: string;
      problemSummary: string;
      scheduledSlot: string;
      scheduledDate: string;
      scheduledStartTime: string;
      scheduledEndTime: string;
      address: string;
      landmark?: string;
    }) => {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not create booking');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
      return data.booking as Booking;
    },
    [broadcastSync]
  );

  const updateBookingAction = useCallback(
    async (
      bookingId: string,
      payload: {
        action:
          | 'ACCEPT'
          | 'DECLINE'
          | 'ON_THE_WAY'
          | 'ARRIVE'
          | 'VERIFY_OTP'
          | 'UPDATE_PROGRESS'
          | 'COMPLETE'
          | 'UPDATE_PARTS'
          | 'REQUEST_RESCHEDULE'
          | 'RESPOND_RESCHEDULE';
        otp?: string;
        progressNote?: string;
        sparePartsCost?: number;
        sparePartsNote?: string;
        technicianId?: string;
        declineReason?: string;
        rescheduleDate?: string;
        rescheduleStartTime?: string;
        rescheduleEndTime?: string;
        rescheduleRequestId?: string;
        rescheduleDecision?: 'APPROVE' | 'REJECT';
      }
    ) => {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not update booking');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
      return data.booking as Booking;
    },
    [broadcastSync]
  );

  const toggleTechnicianOnline = useCallback(
    async (technicianId: string, isOnline: boolean) => {
      const res = await fetch('/api/technicians', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicianId, isOnline }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update availability');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const updateTechnicianAvailability = useCallback(
    async (input: {
      technicianId: string;
      isOnline: boolean;
      unavailableFrom: string | null;
      unavailableUntil: string | null;
      unavailabilityReason: string;
    }) => {
      const res = await fetch('/api/technicians', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update availability');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const updateTechnicianWorkingHours = useCallback(
    async (technicianId: string, workingHours: WeeklyWorkingHours) => {
      const res = await fetch('/api/technicians', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicianId, workingHours }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update working hours');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const updateTechnicianHolidays = useCallback(
    async (technicianId: string, holidays: ProviderHoliday[]) => {
      const res = await fetch('/api/technicians', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicianId, holidays }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update holidays');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const updateTechnicianServiceAreas = useCallback(
    async (technicianId: string, serviceAreas: ProviderServiceArea[]) => {
      const res = await fetch('/api/technicians', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicianId, serviceAreas }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update service areas');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const updateTechnicianJobCapacity = useCallback(
    async (technicianId: string, dailyJobCapacity: number) => {
      const res = await fetch('/api/technicians', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicianId, dailyJobCapacity }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update daily job capacity');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const updateTechnicianKyc = useCallback(
    async (technicianId: string, kycStatus: KycStatus) => {
      const res = await fetch('/api/technicians', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ technicianId, kycStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update KYC status');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const updateCategoryRate = useCallback(
    async (
      categoryId: string,
      baseInspectionFee: number,
      standardServiceCharge?: number
    ) => {
      const res = await fetch('/api/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId,
          baseInspectionFee,
          standardServiceCharge,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update category fee');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  const resolveDispute = useCallback(
    async (disputeId: string, status: 'RESOLVED' | 'REFUNDED') => {
      const res = await fetch('/api/disputes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disputeId, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update dispute');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      broadcastSync();
    },
    [broadcastSync]
  );

  return (
    <LiveSyncContext.Provider
      value={{
        snapshot,
        snapshotError,
        loading,
        connected,
        activeTechnicianId,
        setActiveTechnicianId,
        refresh,
        notify,
        createBooking,
        updateBookingAction,
        toggleTechnicianOnline,
        updateTechnicianAvailability,
        updateTechnicianWorkingHours,
        updateTechnicianHolidays,
        updateTechnicianServiceAreas,
        updateTechnicianJobCapacity,
        updateTechnicianKyc,
        updateCategoryRate,
        resolveDispute,
      }}
    >
      {children}

      {/* Floating Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-20 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-lg backdrop-blur-md transition-all ${
              toast.variant === 'error'
                ? 'border-red-200 bg-red-50/95 text-red-900'
                : toast.variant === 'success'
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-950'
                : 'border-slate-200 bg-white/95 text-slate-900'
            }`}
          >
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs opacity-80">{toast.description}</p>
            )}
          </div>
        ))}
      </div>
    </LiveSyncContext.Provider>
  );
}

export function useLiveSync() {
  const ctx = useContext(LiveSyncContext);
  if (!ctx) {
    throw new Error('useLiveSync must be used inside LiveSyncProvider');
  }
  return ctx;
}
