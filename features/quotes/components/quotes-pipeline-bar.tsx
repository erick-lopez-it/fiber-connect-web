"use client";

import { FiBarChart2, FiCheckCircle } from "react-icons/fi";
import { TbFileInvoice } from "react-icons/tb";
import { formatCurrency } from "@/shared/utils/formatters";
import type { QuoteCounts } from "../quotes.types";

interface QuotesPipelineBarProps {
  counts: QuoteCounts;
}

const SEGMENTS = [
  {
    key: "DRAFT",
    label: "Borradores",
    barClass: "bg-(--t-line-2)",
    tickClass: "t-tick-muted",
  },
  {
    key: "SENT",
    label: "Enviados",
    barClass: "bg-(--t-side-accent)",
    tickClass: "",
  },
  {
    key: "APPROVED",
    label: "Aprobados",
    barClass: "bg-(--t-accent-2)",
    tickClass: "t-tick-2",
  },
  {
    key: "REJECTED",
    label: "Rechazados",
    barClass: "bg-(--t-bad)",
    tickClass: "bg-(--t-bad)!",
  },
] as const;

export default function QuotesPipelineBar({ counts }: QuotesPipelineBarProps) {
  const approvalRate =
    counts.ALL > 0 ? Math.round((counts.APPROVED / counts.ALL) * 100) : 0;

  return (
    <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-12">
      <div
        data-card
        className="t-card-deep rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-4"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <TbFileInvoice className="size-4" />
            </span>
            <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
              Volumen cotizado
            </h2>
          </div>
          <span className="t-badge tabular-nums">
            {counts.ALL} {counts.ALL === 1 ? "doc." : "docs."}
          </span>
        </div>

        <div>
          <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
            {formatCurrency(counts.TOTAL_AMOUNT)}
          </p>
          <p className="mt-1.5 text-[12px] text-(--t-muted)">
            Importe activo (excluye rechazados)
          </p>
        </div>

        <div className="flex items-center gap-2 pt-2.5 border-t border-(--t-line) text-[12px] text-(--t-muted)">
          <i className="t-tick h-3!" aria-hidden="true" />
          <span className="truncate">
            {counts.SENT} enviados en seguimiento
          </span>
        </div>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-3"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiCheckCircle className="size-4" />
            </span>
            <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
              Aprobación
            </h2>
          </div>
          <span
            className={
              counts.APPROVED > 0
                ? "t-badge t-badge-accent-2 tabular-nums"
                : "t-badge tabular-nums"
            }
          >
            {counts.APPROVED}
          </span>
        </div>

        <div>
          <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
            {approvalRate}%
          </p>
          <p className="mt-1.5 text-[12px] text-(--t-muted)">
            {counts.ALL > 0
              ? `${counts.APPROVED} de ${counts.ALL} presupuestos aprobados`
              : "Sin presupuestos registrados"}
          </p>
        </div>

        <div className="h-1.5 rounded-full bg-(--t-card-2) overflow-hidden">
          <div
            className="h-full rounded-full bg-(--t-accent-2) transition-all duration-500"
            style={{ width: `${approvalRate}%` }}
          />
        </div>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 sm:col-span-2 xl:col-span-5"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiBarChart2 className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
                Embudo comercial
              </h2>
              <p className="text-[12px] text-(--t-muted) truncate">
                Distribución actual por estado
              </p>
            </div>
          </div>
        </div>

        <div className="h-2 rounded-full bg-(--t-card-2) overflow-hidden flex gap-0.5">
          {counts.ALL > 0 &&
            SEGMENTS.map((seg) => (
              <div
                key={seg.key}
                className={`h-full ${seg.barClass} transition-all duration-500`}
                style={{ width: `${(counts[seg.key] / counts.ALL) * 100}%` }}
              />
            ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-(--t-line)">
          {SEGMENTS.map((seg) => (
            <div key={seg.key} className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i
                  className={`t-tick h-3! ${seg.tickClass}`}
                  aria-hidden="true"
                />
                <span className="text-[11.5px] font-medium text-(--t-muted) truncate">
                  {seg.label}
                </span>
              </div>
              <p className="mt-1 text-[18px] font-semibold leading-none tracking-[-0.015em] text-(--t-text) tabular-nums">
                {counts[seg.key]}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
