"use client";

import { FiCheckCircle, FiClock, FiLayers } from "react-icons/fi";
import { formatCurrency } from "@/shared/utils/formatters";

interface OrdersSummaryStripProps {
  paidTotal: number;
  unpaidTotal: number;
  totalCount: number;
  pendingCount: number;
  inProgressCount: number;
  completedCount: number;
}

export default function OrdersSummaryStrip({
  paidTotal,
  unpaidTotal,
  totalCount,
  pendingCount,
  inProgressCount,
  completedCount,
}: OrdersSummaryStripProps) {
  const grossVolume = paidTotal + unpaidTotal;
  const paidPercent =
    grossVolume > 0
      ? Math.min(100, Math.round((paidTotal / grossVolume) * 100))
      : 0;

  return (
    <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-12">
      <div
        data-card
        className="t-card-deep rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-4"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiCheckCircle className="size-4" />
            </span>
            <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
              Facturación cobrada
            </h2>
          </div>
          <span
            className={
              paidPercent > 0
                ? "t-badge t-badge-accent tabular-nums"
                : "t-badge tabular-nums"
            }
          >
            {paidPercent}%
          </span>
        </div>

        <div>
          <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
            {formatCurrency(paidTotal)}
          </p>
          <p className="mt-1.5 text-[12px] text-(--t-muted) tabular-nums">
            Volumen total: {formatCurrency(grossVolume)}
          </p>
        </div>

        <div className="h-1.5 rounded-full bg-(--t-card-2) overflow-hidden">
          <div
            className="h-full rounded-full bg-(--t-side-accent) transition-all duration-500"
            style={{ width: `${paidPercent}%` }}
          />
        </div>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-3"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiClock className="size-4" />
            </span>
            <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
              Por cobrar
            </h2>
          </div>
          <span className="t-badge tabular-nums">
            {unpaidTotal > 0 ? "Pendiente" : "Al día"}
          </span>
        </div>

        <div>
          <p
            className={`text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] tabular-nums truncate ${
              unpaidTotal > 0 ? "text-(--t-warn)" : "text-(--t-text)"
            }`}
          >
            {formatCurrency(unpaidTotal)}
          </p>
          <p className="mt-1.5 text-[12px] text-(--t-muted)">
            {unpaidTotal > 0
              ? "Importe pendiente de confirmación"
              : "Sin saldos pendientes de cobro"}
          </p>
        </div>

        <div className="flex items-center gap-2 pt-2.5 border-t border-(--t-line) text-[12px] text-(--t-muted)">
          <i className="t-tick t-tick-2 h-3!" aria-hidden="true" />
          <span className="truncate">Cobranza sobre órdenes activas</span>
        </div>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 sm:col-span-2 xl:col-span-5"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiLayers className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
                Estado operativo
              </h2>
              <p className="text-[12px] text-(--t-muted) truncate">
                Distribución del flujo de órdenes
              </p>
            </div>
          </div>
          <span className="t-badge tabular-nums">
            {totalCount} {totalCount === 1 ? "orden" : "órdenes"}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-(--t-line)">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <i className="t-tick h-3.5!" aria-hidden="true" />
              <span className="text-[12px] font-medium text-(--t-muted) truncate">
                Pendientes
              </span>
            </div>
            <p className="mt-1.5 text-[24px] sm:text-[26px] font-semibold leading-none tracking-[-0.02em] text-(--t-text) tabular-nums">
              {pendingCount}
            </p>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <i className="t-tick t-tick-2 h-3.5!" aria-hidden="true" />
              <span className="text-[12px] font-medium text-(--t-muted) truncate">
                En proceso
              </span>
            </div>
            <p className="mt-1.5 text-[24px] sm:text-[26px] font-semibold leading-none tracking-[-0.02em] text-(--t-text) tabular-nums">
              {inProgressCount}
            </p>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <i className="t-tick t-tick-ink h-3.5!" aria-hidden="true" />
              <span className="text-[12px] font-medium text-(--t-muted) truncate">
                Completadas
              </span>
            </div>
            <p className="mt-1.5 text-[24px] sm:text-[26px] font-semibold leading-none tracking-[-0.02em] text-(--t-text) tabular-nums">
              {completedCount}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
