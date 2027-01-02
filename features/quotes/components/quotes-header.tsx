"use client";

import { FiPlus } from "react-icons/fi";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { formatCurrency } from "@/shared/utils/formatters";
import type { QuoteCounts } from "../quotes.types";

interface QuotesHeaderProps {
  counts: QuoteCounts;
  error: string | null;
  canExport: boolean;
  onRetry: () => void;
  onExportXlsx: () => void;
  onExportCsv: () => void;
  onStartNew: () => void;
}

export default function QuotesHeader({
  counts,
  error,
  canExport,
  onRetry,
  onExportXlsx,
  onExportCsv,
  onStartNew,
}: QuotesHeaderProps) {
  return (
    <>
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-current/20 bg-(--t-bad-soft) px-4 py-3 text-[12.5px] text-(--t-bad) flex flex-wrap items-center justify-between gap-2"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="t-btn-ghost h-8 px-3 text-[12px]"
          >
            Reintentar
          </button>
        </div>
      )}

      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Presupuestos"
            className="text-[28px] sm:text-[34px] font-semibold leading-[1.06] tracking-[-0.025em] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {counts.ALL} presupuestos · {counts.APPROVED} aprobados ·{" "}
            {formatCurrency(counts.TOTAL_AMOUNT)} cotizados
          </p>
        </div>

        <div className="fc-phead-actions">
          <ExportActionMenu
            disabled={!canExport}
            onExportXlsx={onExportXlsx}
            onExportCsv={onExportCsv}
          />
          <button
            type="button"
            onClick={onStartNew}
            className="t-btn-primary shrink-0"
          >
            <FiPlus className="size-4" />
            Nuevo presupuesto
          </button>
        </div>
      </header>
    </>
  );
}
