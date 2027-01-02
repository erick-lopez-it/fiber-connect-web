"use client";

import { FiAlertCircle, FiSliders } from "react-icons/fi";
import { StatusPill } from "@/shared/ui/status-pill";
import type { ImportPreviewResponse } from "../imports.types";

interface ImportPreviewSummaryProps {
  preview: ImportPreviewResponse | null;
  totalRows: number;
}

export default function ImportPreviewSummary({
  preview,
  totalRows,
}: ImportPreviewSummaryProps) {
  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 sm:p-5 space-y-3 min-w-0"
    >
      <div className="t-chead justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="t-disc">
            <FiSliders className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15.5px] font-semibold text-(--t-text) leading-tight">
              Vista previa y validación
            </h2>
            <p className="text-[12.5px] text-(--t-muted) mt-0.5">
              Revisa los resultados de validación antes de confirmar el lote.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 tabular-nums">
          <span className="t-pill t-pill-neutral">
            {preview?.totalRows ?? totalRows} filas totales
          </span>
          {preview?.validRows !== undefined && (
            <StatusPill
              tone={preview.validRows > 0 ? "good" : "neutral"}
              size="sm"
            >
              {preview.validRows} válidas
            </StatusPill>
          )}
          {preview?.errorRows ? (
            <StatusPill tone="bad" size="sm">
              {preview.errorRows} con errores
            </StatusPill>
          ) : null}
        </div>
      </div>

      {preview?.warnings && preview.warnings.length > 0 && (
        <div className="rounded-[14px] bg-(--t-warn-soft) px-4 py-3 text-[12.5px] text-(--t-warn) space-y-1 min-w-0">
          {preview.warnings.map((w) => (
            <p key={w} className="flex items-start gap-2 min-w-0">
              <FiAlertCircle className="size-3.5 shrink-0 mt-0.5" />
              <span className="min-w-0 wrap-break-word">{w}</span>
            </p>
          ))}
        </div>
      )}

      {preview?.errors && preview.errors.length > 0 && (
        <div className="rounded-[14px] bg-(--t-bad-soft) px-4 py-3 text-[12.5px] text-(--t-bad) space-y-1 min-w-0">
          <p className="font-semibold tabular-nums">
            Errores detectados en el preview ({preview.errors.length}):
          </p>
          <ul className="list-disc pl-5 space-y-0.5 tabular-nums wrap-break-word">
            {preview.errors.slice(0, 5).map((err, idx) => (
              <li key={`${err.row ?? err.rowIndex ?? idx}-${err.message}`}>
                Fila {(err.row ?? err.rowIndex ?? idx) + 1}
                {err.field || err.column ? ` (${err.field ?? err.column})` : ""}
                : {err.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
