"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceOrderStatus } from "@/features/orders/orders.types";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiGet, apiPatch } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";

export interface ScheduleEventItem {
  id: string;
  orderNumber: string;
  type: "PRODUCT" | "SERVICE";
  status: ServiceOrderStatus;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  serviceId: string | null;
  serviceName: string | null;
  preferredDate: string | null;
  preferredTime: string | null;
  scheduledEndAt: string | null;
  technicianName: string | null;
  total: number;
  isPaid: boolean;
}

export interface ScheduleOverlapItem {
  dateKey: string;
  preferredTime: string;
  technicianName: string | null;
  orderIds: string[];
  orderNumbers: string[];
}

interface ScheduleApiResponse {
  events: ScheduleEventItem[];
  overlaps: ScheduleOverlapItem[];
}

export interface ReschedulePayload {
  preferredDate: string;
  preferredTime?: string | null;
  scheduledEndAt?: string | null;
  technicianName?: string | null;
}

const MAX_RANGE_MS = 85 * 24 * 3600 * 1000;

export function clampScheduleRange(
  from: Date,
  to: Date,
): { from: Date; to: Date } {
  if (to.getTime() - from.getTime() <= MAX_RANGE_MS) {
    return { from, to };
  }
  return {
    from,
    to: new Date(from.getTime() + MAX_RANGE_MS),
  };
}

export function useSchedule(rangeFrom: Date, rangeTo: Date, enabled = true) {
  const [events, setEvents] = useState<ScheduleEventItem[]>([]);
  const [overlaps, setOverlaps] = useState<ScheduleOverlapItem[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const clamped = clampScheduleRange(rangeFrom, rangeTo);
  const fromIso = clamped.from.toISOString();
  const toIso = clamped.to.toISOString();

  const refetch = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    let active = true;
    const _tick = reloadTick;
    const params = new URLSearchParams({ from: fromIso, to: toIso });

    setLoading(true);
    setError(null);

    apiGet<ScheduleApiResponse>(
      `${API_CONFIG.ENDPOINTS.SCHEDULE}?${params.toString()}`,
    )
      .then((res) => {
        if (!active) return;
        setEvents(res.events ?? []);
        setOverlaps(res.overlaps ?? []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(getErrorMessage(err, "Error al cargar agenda"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [enabled, fromIso, toIso, reloadTick]);

  const reschedule = useCallback(
    async (orderId: string, payload: ReschedulePayload) => {
      const updated = await apiPatch(
        API_CONFIG.ENDPOINTS.SCHEDULE_RESCHEDULE(orderId),
        payload,
      );
      refetch();
      return updated;
    },
    [refetch],
  );

  return {
    events,
    overlaps,
    loading,
    error,
    refetch,
    reschedule,
  };
}
