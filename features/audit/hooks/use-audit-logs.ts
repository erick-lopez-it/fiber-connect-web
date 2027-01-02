"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import { ApiError, apiClientWithMeta } from "@/shared/utils/api-client";
import type { AuditLog, AuditLogFilters } from "../audit.types";

interface UseAuditLogsOptions {
  enabled?: boolean;
}

interface UseAuditLogsResult {
  logs: AuditLog[];
  total: number;
  loading: boolean;
  error: string | null;
  filters: AuditLogFilters;
  setFilters: (filters: AuditLogFilters) => void;
  refetch: () => Promise<void>;
}

function buildAuditQuery(filters: AuditLogFilters): string {
  const params = new URLSearchParams();
  const limit = filters.limit ?? 50;
  const offset = filters.offset ?? 0;
  const page = Math.floor(offset / Math.max(1, limit)) + 1;

  if (filters.entity) params.set("entity", filters.entity);
  if (filters.userId) params.set("userId", filters.userId);
  if (filters.action) params.set("action", filters.action);
  if (filters.startDate) {
    const fromDate = filters.startDate.includes("T")
      ? filters.startDate
      : `${filters.startDate}T00:00:00.000Z`;
    params.set("from", fromDate);
  }
  if (filters.endDate) {
    const toDate = filters.endDate.includes("T")
      ? filters.endDate
      : `${filters.endDate}T23:59:59.999Z`;
    params.set("to", toDate);
  }
  params.set("page", String(page));
  params.set("limit", String(limit));
  return `${API_CONFIG.ENDPOINTS.AUDIT}?${params.toString()}`;
}

export const useAuditLogs = (
  initialFilters?: AuditLogFilters,
  options?: UseAuditLogsOptions,
): UseAuditLogsResult => {
  const enabled = options?.enabled ?? true;
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogFilters>(
    initialFilters ?? { limit: 50, offset: 0 },
  );
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const fetchLogs = useCallback(async () => {
    if (!enabled) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError(null);

    try {
      const res = await apiClientWithMeta<AuditLog[]>(
        buildAuditQuery(filters),
        { method: "GET", signal: controller.signal },
      );
      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }
      setLogs(res.data);
      setTotal(res.meta?.pagination?.total ?? res.data.length);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof ApiError && err.details?.aborted === true) ||
        requestId !== requestIdRef.current
      ) {
        return;
      }
      setError(err instanceof Error ? err.message : "Error al cargar logs");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [filters, enabled]);

  useEffect(() => {
    if (!enabled) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      requestIdRef.current += 1;
      setLoading(false);
      return;
    }

    void fetchLogs();

    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [enabled, fetchLogs]);

  return {
    logs,
    total,
    loading,
    error,
    filters,
    setFilters,
    refetch: fetchLogs,
  };
};
