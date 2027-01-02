"use client";

import { useState } from "react";
import { FiClock, FiEye, FiRotateCcw, FiUpload } from "react-icons/fi";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardSectionSkeleton } from "@/shared/ui/dashboard-skeletons";
import { StatusPill, type StatusTone } from "@/shared/ui/status-pill";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  IMPORT_ENTITIES,
  type ImportBatchDetail,
  type ImportBatchSummary,
} from "../imports.types";
import ImportBatchDetailModal from "./import-batch-detail-modal";

interface ImportHistoryTabProps {
  batches: readonly ImportBatchSummary[];
  loading: boolean;
  error: string | null;
  isSuperAdmin: boolean;
  rollingBackId: string | null;
  loadingDetail: boolean;
  onRefetch: () => Promise<void>;
  onFetchDetail: (batchId: string) => Promise<ImportBatchDetail>;
  onRollback: (batchId: string) => Promise<void>;
  onSuccess: (title: string, msg?: string) => void;
  onError: (title: string, msg?: string) => void;
}

function getBatchTone(status: string): StatusTone {
  const upper = status.toUpperCase();
  if (
    upper.includes("ROLLBACK") ||
    upper.includes("REVERT") ||
    upper.includes("PARTIAL")
  )
    return "warn";
  if (upper.includes("FAIL") || upper.includes("ERROR")) return "bad";
  if (
    upper.includes("COMPLETE") ||
    upper.includes("COMMIT") ||
    upper.includes("SUCCESS")
  ) {
    return "good";
  }
  return "neutral";
}

function formatBatchStatus(status: string): string {
  const upper = status.toUpperCase();
  if (upper.includes("ROLLBACK") || upper.includes("REVERT"))
    return "Revertido";
  if (upper.includes("PARTIAL")) return "Parcial";
  if (upper.includes("FAIL") || upper.includes("ERROR")) return "Con error";
  if (
    upper.includes("COMPLETE") ||
    upper.includes("COMMIT") ||
    upper.includes("SUCCESS")
  ) {
    return "Completado";
  }
  if (
    upper.includes("PEND") ||
    upper.includes("PROCESS") ||
    upper.includes("QUEUE") ||
    upper.includes("RUN")
  ) {
    return "Pendiente";
  }
  return status;
}

function getFileFormatBadge(
  fileName: string | null | undefined,
): "XLSX" | "CSV" | null {
  if (!fileName) return null;
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) return "XLSX";
  if (lower.endsWith(".csv")) return "CSV";
  return null;
}

function formatTargetLabel(batch: ImportBatchSummary): string {
  if (batch.targetKind === "DATASET") {
    return batch.datasetName ? `Dataset · ${batch.datasetName}` : "Dataset";
  }
  const ent = IMPORT_ENTITIES.find((e) => e.id === batch.targetEntity);
  return ent ? ent.label : (batch.targetEntity ?? "Entidad");
}

export default function ImportHistoryTab({
  batches,
  loading,
  error,
  isSuperAdmin,
  rollingBackId,
  loadingDetail,
  onRefetch,
  onFetchDetail,
  onRollback,
  onSuccess,
  onError,
}: ImportHistoryTabProps) {
  const [selectedDetail, setSelectedDetail] =
    useState<ImportBatchDetail | null>(null);
  const [rollbackTarget, setRollbackTarget] =
    useState<ImportBatchSummary | null>(null);

  const openDetail = async (batch: ImportBatchSummary) => {
    try {
      setSelectedDetail(await onFetchDetail(batch.id));
    } catch (err) {
      onError(
        "Error",
        getErrorMessage(err, "No se pudo cargar el detalle del lote"),
      );
    }
  };

  const confirmRollback = async () => {
    if (!rollbackTarget) return;
    try {
      await onRollback(rollbackTarget.id);
      onSuccess(
        "Rollback ejecutado",
        `El lote ${rollbackTarget.fileName ?? rollbackTarget.id.slice(0, 8)} fue revertido.`,
      );
      setRollbackTarget(null);
      if (selectedDetail?.id === rollbackTarget.id) setSelectedDetail(null);
    } catch (err) {
      onError(
        "No se pudo revertir el lote",
        getErrorMessage(err, "Error al ejecutar rollback"),
      );
    }
  };

  if (loading) return <DashboardSectionSkeleton />;
  if (error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar el historial de importaciones"
        description={error}
        onRetry={() => void onRefetch()}
      />
    );
  }

  if (batches.length === 0) {
    return (
      <div
        data-card
        className="t-card rounded-[22px] p-10 flex flex-col items-center justify-center text-center gap-3 min-w-0"
      >
        <span className="t-disc">
          <FiUpload className="size-4" />
        </span>
        <h3 className="text-[15.5px] font-semibold text-(--t-text)">
          Aún no hay lotes importados
        </h3>
        <p className="text-[13px] text-(--t-muted) max-w-md">
          Cuando confirmes una importación desde el asistente, aparecerá aquí
          con su detalle y métricas.
        </p>
      </div>
    );
  }

  return (
    <>
      <div data-card className="t-card rounded-[22px] overflow-hidden min-w-0">
        <div className="t-chead justify-between flex-wrap gap-3 px-4 sm:px-5 py-4 border-b border-(--t-line)">
          <div className="flex items-center gap-3 min-w-0">
            <span className="t-disc">
              <FiClock className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-semibold text-(--t-text) leading-tight">
                Lotes procesados
              </h2>
              <p className="text-[12.5px] text-(--t-muted) mt-0.5">
                Registro de importaciones confirmadas y su estado de ejecución.
              </p>
            </div>
          </div>
          <span className="t-badge tabular-nums">{batches.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="t-table w-full min-w-[680px]">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Archivo</th>
                <th>Destino</th>
                <th>Estado</th>
                <th>Resultados</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((batch) => {
                const isRolledBack =
                  Boolean(batch.rolledBackAt) ||
                  batch.status.toUpperCase().includes("ROLLBACK");
                const canRollback =
                  isSuperAdmin &&
                  !isRolledBack &&
                  !batch.status.toUpperCase().includes("FAIL");

                const formatBadge = getFileFormatBadge(batch.fileName);

                return (
                  <tr key={batch.id}>
                    <td className="text-[12.5px] text-(--t-muted) whitespace-nowrap tabular-nums">
                      {new Date(batch.createdAt).toLocaleString("es-AR")}
                    </td>
                    <td className="font-semibold text-(--t-text)">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate max-w-60">
                          {batch.fileName || `Lote ${batch.id.slice(0, 8)}`}
                        </span>
                        {formatBadge && (
                          <span className="t-badge shrink-0">
                            {formatBadge}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="text-[13px] text-(--t-text)">
                      {formatTargetLabel(batch)}
                    </td>
                    <td>
                      <StatusPill tone={getBatchTone(batch.status)} size="sm">
                        {formatBatchStatus(batch.status)}
                      </StatusPill>
                    </td>
                    <td className="text-[12.5px] text-(--t-muted) whitespace-nowrap tabular-nums">
                      <span
                        className={
                          batch.insertedCount > 0
                            ? "font-semibold text-(--t-text)"
                            : "text-(--t-muted)"
                        }
                      >
                        +{batch.insertedCount}
                      </span>{" "}
                      ·{" "}
                      <span
                        className={
                          batch.updatedCount > 0
                            ? "font-semibold text-(--t-text)"
                            : "text-(--t-muted)"
                        }
                      >
                        ~{batch.updatedCount}
                      </span>{" "}
                      ·{" "}
                      <span
                        className={
                          batch.failedCount > 0
                            ? "font-semibold text-(--t-bad)"
                            : "text-(--t-muted)"
                        }
                      >
                        !{batch.failedCount}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(batch)}
                          disabled={loadingDetail}
                          className="t-ibtn"
                          aria-label="Ver detalle del lote"
                          title="Ver detalle"
                        >
                          <FiEye className="size-3.5" />
                        </button>
                        {canRollback && (
                          <button
                            type="button"
                            onClick={() => setRollbackTarget(batch)}
                            disabled={rollingBackId === batch.id}
                            className="t-btn t-btn-sm text-(--t-bad)"
                          >
                            <FiRotateCcw className="size-3.5 shrink-0" />
                            <span>Rollback</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ImportBatchDetailModal
        detail={selectedDetail}
        onClose={() => setSelectedDetail(null)}
      />

      <ConfirmModal
        isOpen={Boolean(rollbackTarget)}
        onClose={() => setRollbackTarget(null)}
        onConfirm={() => void confirmRollback()}
        title="Confirmar rollback de importación"
        message={`¿Seguro que deseas revertir el lote "${rollbackTarget?.fileName ?? rollbackTarget?.id.slice(0, 8) ?? ""}"? Los registros insertados en este lote serán eliminados o restaurados según corresponda.`}
        confirmText="Ejecutar rollback"
        type="danger"
        isLoading={Boolean(rollingBackId)}
      />
    </>
  );
}
