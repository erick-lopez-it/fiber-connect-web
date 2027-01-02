"use client";

import { useCallback, useEffect, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiGet } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";

export interface ScheduleAvailabilitySlot {
  label: string;
  available: boolean;
  count?: number;
  detail?: string;
}

export interface ScheduleOccupiedItem {
  id: string;
  time: string;
  label: string;
  technician?: string | null;
}

export interface ScheduleAvailabilityData {
  date: string;
  occupiedCount: number;
  capacity: number | null;
  slots: ScheduleAvailabilitySlot[];
  occupiedItems: ScheduleOccupiedItem[];
}

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return "";
}

function readNumber(
  obj: Record<string, unknown>,
  keys: string[],
): number | null {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === "number" && Number.isFinite(val)) return val;
  }
  return null;
}

function normalizeAvailabilityResponse(
  date: string,
  raw: unknown,
): ScheduleAvailabilityData {
  const slots: ScheduleAvailabilitySlot[] = [];
  const occupiedItems: ScheduleOccupiedItem[] = [];

  if (Array.isArray(raw)) {
    raw.forEach((entry, idx) => {
      if (typeof entry === "string") {
        slots.push({ label: entry, available: true });
      } else if (isRecord(entry)) {
        const time = readString(entry, [
          "preferredTime",
          "time",
          "slot",
          "window",
          "label",
        ]);
        const label =
          readString(entry, [
            "serviceName",
            "customerName",
            "orderNumber",
            "title",
          ]) || "Turno reservado";
        occupiedItems.push({
          id: readString(entry, ["id", "orderId"]) || `occ-${idx}`,
          time: time || "Sin horario",
          label,
          technician: readString(entry, ["technician", "assignedTo"]) || null,
        });
      }
    });
    return {
      date,
      occupiedCount: occupiedItems.length,
      capacity: null,
      slots,
      occupiedItems,
    };
  }

  if (!isRecord(raw)) {
    return { date, occupiedCount: 0, capacity: null, slots, occupiedItems };
  }

  const rawSlots = raw.slots;
  if (Array.isArray(rawSlots)) {
    for (const s of rawSlots) {
      if (typeof s === "string") {
        slots.push({ label: s, available: true });
      } else if (isRecord(s)) {
        const label =
          readString(s, ["label", "slot", "time", "window", "range"]) ||
          "Franja";
        const count = readNumber(s, [
          "count",
          "booked",
          "occupiedCount",
          "ordersCount",
        ]);
        const isOccupied =
          s.occupied === true ||
          s.busy === true ||
          s.available === false ||
          s.isAvailable === false;
        const available =
          typeof s.available === "boolean"
            ? s.available
            : typeof s.isAvailable === "boolean"
              ? s.isAvailable
              : !isOccupied;
        slots.push({
          label,
          available,
          count: count ?? undefined,
          detail:
            readString(s, ["customerName", "serviceName", "technician"]) ||
            undefined,
        });
      }
    }
  }

  if (Array.isArray(raw.availableSlots)) {
    for (const s of raw.availableSlots) {
      if (typeof s === "string" && !slots.some((x) => x.label === s)) {
        slots.push({ label: s, available: true });
      }
    }
  }
  if (Array.isArray(raw.busySlots)) {
    for (const s of raw.busySlots) {
      if (typeof s === "string" && !slots.some((x) => x.label === s)) {
        slots.push({ label: s, available: false });
      }
    }
  }

  const rawList =
    raw.occupied ??
    raw.bookings ??
    raw.orders ??
    raw.visits ??
    raw.items ??
    raw.events;
  if (Array.isArray(rawList)) {
    rawList.forEach((entry, idx) => {
      if (!isRecord(entry)) return;
      const orderNum = readString(entry, ["orderNumber"]);
      const serviceName = readString(entry, [
        "serviceName",
        "customerName",
        "title",
      ]);
      const label = orderNum
        ? `#${orderNum}${serviceName ? ` · ${serviceName}` : ""}`
        : serviceName || "Visita programada";
      occupiedItems.push({
        id: readString(entry, ["id", "orderId"]) || `item-${idx}`,
        time:
          readString(entry, ["preferredTime", "time", "slot", "window"]) ||
          "A coordinar",
        label,
        technician:
          readString(entry, ["technician", "assignedTo", "tech"]) || null,
      });
    });
  }

  const busySlotCount = slots.filter((s) => !s.available).length;
  const reportedOccupied = readNumber(raw, [
    "occupiedCount",
    "totalScheduled",
    "bookedCount",
    "count",
    "total",
  ]);
  const occupiedCount =
    reportedOccupied ?? Math.max(occupiedItems.length, busySlotCount);
  const capacity = readNumber(raw, ["capacity", "maxPerDay", "limit"]);

  return {
    date: readString(raw, ["date"]) || date,
    occupiedCount,
    capacity,
    slots,
    occupiedItems,
  };
}

export function useScheduleAvailability(date: string) {
  const [availability, setAvailability] =
    useState<ScheduleAvailabilityData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAvailability = useCallback(
    async (cleanDate: string, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ date: cleanDate });
        const res = await apiGet<unknown>(
          `${API_CONFIG.ENDPOINTS.SCHEDULE_AVAILABILITY}?${params.toString()}`,
          signal ? { signal } : undefined,
        );
        if (!signal?.aborted) {
          setAvailability(normalizeAvailabilityResponse(cleanDate, res));
        }
      } catch (err: unknown) {
        if (!signal?.aborted) {
          setAvailability(null);
          setError(
            getErrorMessage(err, "No se pudo consultar la disponibilidad"),
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  const refetch = useCallback(() => {
    const cleanDate = date.trim();
    if (!DATE_KEY_REGEX.test(cleanDate)) return;
    void loadAvailability(cleanDate);
  }, [date, loadAvailability]);

  useEffect(() => {
    const cleanDate = date.trim();
    if (!DATE_KEY_REGEX.test(cleanDate)) {
      setAvailability(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    void loadAvailability(cleanDate, controller.signal);

    return () => {
      controller.abort();
    };
  }, [date, loadAvailability]);

  return { availability, loading, error, refetch };
}
