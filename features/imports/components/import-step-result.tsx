"use client";

import {
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiPlusCircle,
} from "react-icons/fi";
import { StatusPill, type StatusTone } from "@/shared/ui/status-pill";
import type { ImportCommitResponse } from "../imports.types";

interface ImportStepResultProps {
  result: ImportCommitResponse;
  fileName: string;
  onStartNew: () => void;
  onViewHistory: () => void;
}

function getResultTone(
  status: string | undefined,
  failed: number,
  inserted: number,
  updated: number,
): StatusTone {
  const upper = status?.toUpperCase() ?? "";
  if (upper.includes("FAIL") || upper.includes("ERROR")) return "bad";
  if (failed > 0 && inserted === 0 && updated === 0) return "bad";
  if (
    failed > 0 ||
    upper.includes("PARTIAL") ||
    upper.includes("ROLLBACK") ||
    upper.includes("REVERT")
  ) {
    return "warn";
  }
  return "good";
}

function formatResultStatus(
  status: string | undefined,
  failed: number,
): string {
  if (!status) {
    return failed > 0 ? "Completado con avisos" : "Completado";
  }
  const upper = status.toUpperCase();
  if (upper.includes("ROLLBACK") || upper.includes("REVERT"))
    return "Revertido";
  if (upper.includes("FAIL") || upper.includes("ERROR")) return "Con error";
  if (upper.includes("PARTIAL")) return "Completado con avisos";
  if (
    upper.includes("COMPLETE") ||
    upper.includes("COMMIT") ||
    upper.includes("SUCCESS")
  ) {
    return failed > 0 ? "Completado con avisos" : "Completado";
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

export default function ImportStepResult({
  result,
  fileName,
  onStartNew,
  onViewHistory,
}: ImportStepResultProps) {
  const inserted = result.insertedCount ?? result.createdCount ?? 0;
  const updated = result.updatedCount ?? 0;
  const skipped = result.skippedCount ?? 0;
  const failed =
    result.failedCount ?? result.errorCount ?? result.errors?.length ?? 0;
  const batchId = result.batchId ?? result.id;
  const tone = getResultTone(result.status, failed, inserted, updated);

  const metrics = [
    { label: "Insertados", value: inserted, isError: false },
    { label: "Actualizados", value: updated, isError: false },
    { label: "Omitidos", value: skipped, isError: false },
    { label: "Con error", value: failed, isError: true },
  ] as const;

  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 sm:p-5 md:p-6 space-y-5 min-w-0"
    >
      <div className="t-chead justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="t-disc">
            {tone === "bad" ? (
              <FiAlertTriangle className="size-4" />
            ) : (
              <FiCheckCircle className="size-4" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="text-[16.5px] font-semibold text-(--t-text) leading-tight">
              Importación finalizada
            </h2>
            <p className="text-[12.5px] text-(--t-muted) mt-0.5 truncate tabular-nums">
              Archivo: {fileName || "Excel"}
              {batchId ? ` · Lote ${batchId.slice(0, 8)}` : ""}
            </p>
          </div>
        </div>
        <StatusPill tone={tone}>
          {formatResultStatus(result.status, failed)}
        </StatusPill>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 tabular-nums">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-2xl bg-(--t-card-2) p-4 min-w-0"
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`t-tick ${
                  m.value === 0
                    ? "t-tick-muted"
                    : m.isError
                      ? "bg-(--t-bad)!"
                      : ""
                }`}
              />
              <p className="text-[12px] font-medium text-(--t-muted) truncate">
                {m.label}
              </p>
            </div>
            <p
              className={`mt-2.5 text-[24px] font-semibold leading-none ${
                m.value === 0
                  ? "text-(--t-muted)"
                  : m.isError
                    ? "text-(--t-bad)"
                    : "text-(--t-text)"
              }`}
            >
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {result.errors && result.errors.length > 0 && (
        <div className="rounded-[14px] bg-(--t-bad-soft) p-4 space-y-2 min-w-0">
          <p className="text-[13px] font-semibold text-(--t-bad) tabular-nums">
            Detalle de filas con error ({result.errors.length})
          </p>
          <ul className="text-[12.5px] text-(--t-bad) list-disc pl-5 space-y-1 max-h-48 overflow-y-auto tabular-nums wrap-break-word">
            {result.errors.map((err, idx) => (
              <li key={`${err.row ?? err.rowIndex ?? idx}-${err.message}`}>
                Fila {(err.row ?? err.rowIndex ?? idx) + 1}
                {err.field || err.column ? ` (${err.field ?? err.column})` : ""}
                : {err.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-(--t-line)">
        <button type="button" onClick={onViewHistory} className="t-btn">
          <FiClock className="size-4 shrink-0" />
          <span>Ver historial de lotes</span>
        </button>
        <button type="button" onClick={onStartNew} className="t-btn-primary">
          <FiPlusCircle className="size-4 shrink-0" />
          <span>Nueva importación</span>
        </button>
      </div>
    </div>
  );
}
