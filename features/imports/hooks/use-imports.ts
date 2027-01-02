"use client";

import { useCallback, useEffect, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiGet, apiPost } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type {
  DatasetOption,
  ImportBatchDetail,
  ImportBatchSummary,
  ImportCommitRequest,
  ImportCommitResponse,
  ImportPreviewRequest,
  ImportPreviewResponse,
} from "../imports.types";

function generateIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `imp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeBatchSummary(
  raw: Record<string, unknown>,
): ImportBatchSummary {
  const id = String(raw.id ?? raw.batchId ?? "");
  const inserted = Number(raw.insertedCount ?? raw.createdCount ?? 0);
  const updated = Number(raw.updatedCount ?? 0);
  const skipped = Number(raw.skippedCount ?? 0);
  const failed = Number(raw.failedCount ?? raw.errorCount ?? 0);
  const total = Number(raw.totalRows ?? inserted + updated + skipped + failed);
  return {
    id,
    batchId: raw.batchId ? String(raw.batchId) : id,
    fileName: typeof raw.fileName === "string" ? raw.fileName : null,
    targetKind: raw.targetKind === "DATASET" ? "DATASET" : "ENTITY",
    targetEntity:
      typeof raw.targetEntity === "string"
        ? (raw.targetEntity as ImportBatchSummary["targetEntity"])
        : null,
    datasetId: typeof raw.datasetId === "string" ? raw.datasetId : null,
    datasetName: typeof raw.datasetName === "string" ? raw.datasetName : null,
    mode:
      typeof raw.mode === "string"
        ? (raw.mode as ImportBatchSummary["mode"])
        : undefined,
    status: typeof raw.status === "string" ? raw.status : "COMPLETED",
    totalRows: Number.isFinite(total) ? total : 0,
    insertedCount: Number.isFinite(inserted) ? inserted : 0,
    updatedCount: Number.isFinite(updated) ? updated : 0,
    skippedCount: Number.isFinite(skipped) ? skipped : 0,
    failedCount: Number.isFinite(failed) ? failed : 0,
    createdAt:
      typeof raw.createdAt === "string"
        ? raw.createdAt
        : new Date().toISOString(),
    completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null,
    rolledBackAt:
      typeof raw.rolledBackAt === "string" ? raw.rolledBackAt : null,
    createdByName:
      typeof raw.createdByName === "string" ? raw.createdByName : null,
  };
}

function extractArray(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[];
  if (raw && typeof raw === "object") {
    const obj = raw as {
      items?: unknown[];
      batches?: unknown[];
      data?: unknown[];
    };
    const candidate = obj.items ?? obj.batches ?? obj.data;
    if (Array.isArray(candidate)) return candidate as Record<string, unknown>[];
  }
  return [];
}

export function useImports() {
  const session = useOptionalSession();
  const isAuthenticated = Boolean(session?.isAuthenticated);

  const [batches, setBatches] = useState<ImportBatchSummary[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [batchesError, setBatchesError] = useState<string | null>(null);

  const [datasets, setDatasets] = useState<DatasetOption[]>([]);
  const [loadingDatasets, setLoadingDatasets] = useState(false);

  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const refetchBatches = useCallback(async () => {
    if (!isAuthenticated) {
      setBatches([]);
      setLoadingBatches(false);
      return;
    }
    setLoadingBatches(true);
    setBatchesError(null);
    try {
      const res = await apiGet<unknown>(
        `${API_CONFIG.ENDPOINTS.IMPORTS}?limit=50`,
      );
      setBatches(extractArray(res).map(normalizeBatchSummary));
    } catch (err) {
      setBatchesError(
        getErrorMessage(err, "No se pudo cargar el historial de importaciones"),
      );
    } finally {
      setLoadingBatches(false);
    }
  }, [isAuthenticated]);

  const refetchDatasets = useCallback(async () => {
    if (!isAuthenticated) {
      setDatasets([]);
      return;
    }
    setLoadingDatasets(true);
    try {
      const res = await apiGet<unknown>(
        `${API_CONFIG.ENDPOINTS.DATASETS}?limit=100`,
      );
      const list = extractArray(res)
        .filter((d) => typeof d.id === "string" && typeof d.name === "string")
        .map((d) => ({
          id: String(d.id),
          name: String(d.name),
          slug: typeof d.slug === "string" ? d.slug : undefined,
        }));
      setDatasets(list);
    } catch {
      setDatasets([]);
    } finally {
      setLoadingDatasets(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refetchBatches();
    void refetchDatasets();
  }, [refetchBatches, refetchDatasets]);

  const previewImport = useCallback(
    async (payload: ImportPreviewRequest): Promise<ImportPreviewResponse> => {
      setPreviewing(true);
      try {
        return await apiPost<ImportPreviewResponse>(
          API_CONFIG.ENDPOINTS.IMPORTS_PREVIEW,
          payload,
        );
      } finally {
        setPreviewing(false);
      }
    },
    [],
  );

  const commitImport = useCallback(
    async (payload: ImportCommitRequest): Promise<ImportCommitResponse> => {
      setCommitting(true);
      try {
        const result = await apiPost<ImportCommitResponse>(
          API_CONFIG.ENDPOINTS.IMPORTS_COMMIT,
          payload,
          {
            headers: {
              "Idempotency-Key": generateIdempotencyKey(),
            },
          },
        );
        void refetchBatches();
        if (payload.targetKind === "DATASET" && payload.newDataset) {
          void refetchDatasets();
        }
        return result;
      } finally {
        setCommitting(false);
      }
    },
    [refetchBatches, refetchDatasets],
  );

  const fetchBatchDetail = useCallback(
    async (batchId: string): Promise<ImportBatchDetail> => {
      setLoadingDetail(true);
      try {
        const raw = await apiGet<Record<string, unknown>>(
          `${API_CONFIG.ENDPOINTS.IMPORTS}/${encodeURIComponent(batchId)}`,
        );
        const summary = normalizeBatchSummary(raw);
        return {
          ...summary,
          dedupKey: typeof raw.dedupKey === "string" ? raw.dedupKey : null,
          onError:
            raw.onError === "abort" || raw.onError === "skip"
              ? raw.onError
              : undefined,
          columnMapping: Array.isArray(raw.columnMapping)
            ? (raw.columnMapping as ImportBatchDetail["columnMapping"])
            : undefined,
          errors: Array.isArray(raw.errors)
            ? (raw.errors as ImportBatchDetail["errors"])
            : undefined,
          warnings: Array.isArray(raw.warnings)
            ? (raw.warnings as string[])
            : undefined,
        };
      } finally {
        setLoadingDetail(false);
      }
    },
    [],
  );

  const rollbackBatch = useCallback(
    async (batchId: string): Promise<void> => {
      setRollingBackId(batchId);
      try {
        await apiPost(API_CONFIG.ENDPOINTS.IMPORTS_ROLLBACK(batchId), {});
        await refetchBatches();
      } finally {
        setRollingBackId(null);
      }
    },
    [refetchBatches],
  );

  return {
    batches,
    loadingBatches,
    batchesError,
    refetchBatches,
    datasets,
    loadingDatasets,
    previewing,
    committing,
    rollingBackId,
    loadingDetail,
    previewImport,
    commitImport,
    fetchBatchDetail,
    rollbackBatch,
  };
}
