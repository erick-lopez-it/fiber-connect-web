"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  ApiError,
  apiClientWithMeta,
  apiDelete,
  apiPatch,
  apiPost,
  type PaginationMeta,
} from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { DatasetRecord, DatasetRecordPayload } from "../datasets.types";

export interface UseDatasetRecordsOptions {
  page?: number;
  limit?: number;
  search?: string;
  enabled?: boolean;
}

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

function normalizeRecordsResponse(
  data: unknown,
  meta: { pagination?: PaginationMeta } | undefined,
  fallbackPage: number,
  fallbackLimit: number,
): { records: DatasetRecord[]; pagination: PaginationMeta } {
  if (Array.isArray(data)) {
    const records = data as DatasetRecord[];
    const pagination = meta?.pagination ?? {
      page: fallbackPage,
      limit: fallbackLimit,
      total: records.length,
      totalPages: 1,
      hasNext: false,
      hasPrev: fallbackPage > 1,
    };
    return { records, pagination };
  }

  if (data && typeof data === "object") {
    const obj = data as {
      items?: unknown;
      records?: unknown;
      total?: number;
      page?: number;
      limit?: number;
      totalPages?: number;
      pagination?: PaginationMeta;
    };
    const list = Array.isArray(obj.items)
      ? (obj.items as DatasetRecord[])
      : Array.isArray(obj.records)
        ? (obj.records as DatasetRecord[])
        : [];
    const total = obj.pagination?.total ?? obj.total ?? list.length;
    const page = obj.pagination?.page ?? obj.page ?? fallbackPage;
    const limit = obj.pagination?.limit ?? obj.limit ?? fallbackLimit;
    const totalPages =
      obj.pagination?.totalPages ??
      obj.totalPages ??
      Math.max(1, Math.ceil(total / Math.max(1, limit)));
    return {
      records: list,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: obj.pagination?.hasNext ?? page < totalPages,
        hasPrev: obj.pagination?.hasPrev ?? page > 1,
      },
    };
  }

  return { records: [], pagination: EMPTY_PAGINATION };
}

export function useDatasetRecords(
  datasetId: string | null,
  options?: UseDatasetRecordsOptions,
) {
  const page = options?.page ?? 1;
  const limit = options?.limit ?? 20;
  const search = options?.search?.trim() ?? "";
  const enabled = (options?.enabled ?? true) && Boolean(datasetId);

  const [records, setRecords] = useState<DatasetRecord[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(EMPTY_PAGINATION);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const refetch = useCallback(async () => {
    if (!datasetId || !enabled) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search) {
        params.set("search", search);
      }
      const endpoint = `${API_CONFIG.ENDPOINTS.DATASETS_RECORDS(datasetId)}?${params.toString()}`;
      const res = await apiClientWithMeta<
        unknown,
        { pagination?: PaginationMeta }
      >(endpoint, { method: "GET", signal: controller.signal });
      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }
      const normalized = normalizeRecordsResponse(
        res.data,
        res.meta,
        page,
        limit,
      );
      setRecords(normalized.records);
      setPagination(normalized.pagination);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof ApiError && err.details?.aborted === true) ||
        requestId !== requestIdRef.current
      ) {
        return;
      }
      setError(getErrorMessage(err, "No pudimos cargar los registros"));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [datasetId, enabled, page, limit, search]);

  useEffect(() => {
    if (!enabled) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      requestIdRef.current += 1;
      setRecords([]);
      setPagination(EMPTY_PAGINATION);
      setLoading(false);
      return;
    }
    void refetch();
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [enabled, refetch]);

  const createRecord = useCallback(
    async (payload: DatasetRecordPayload) => {
      if (!datasetId) throw new Error("Dataset no seleccionado");
      const created = await apiPost<DatasetRecord>(
        API_CONFIG.ENDPOINTS.DATASETS_RECORDS(datasetId),
        payload,
      );
      await refetch();
      return created;
    },
    [datasetId, refetch],
  );

  const updateRecord = useCallback(
    async (recordId: string, payload: DatasetRecordPayload) => {
      if (!datasetId) throw new Error("Dataset no seleccionado");
      const updated = await apiPatch<DatasetRecord>(
        `${API_CONFIG.ENDPOINTS.DATASETS_RECORDS(datasetId)}/${encodeURIComponent(recordId)}`,
        payload,
      );
      await refetch();
      return updated;
    },
    [datasetId, refetch],
  );

  const deleteRecord = useCallback(
    async (recordId: string) => {
      if (!datasetId) throw new Error("Dataset no seleccionado");
      await apiDelete(
        `${API_CONFIG.ENDPOINTS.DATASETS_RECORDS(datasetId)}/${encodeURIComponent(recordId)}`,
      );
      await refetch();
    },
    [datasetId, refetch],
  );

  return {
    records,
    pagination,
    loading,
    error,
    refetch,
    createRecord,
    updateRecord,
    deleteRecord,
  };
}
