"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FiArrowRight, FiBarChart2, FiZap } from "react-icons/fi";
import type { UnifiedOrder } from "@/features/orders/orders.types";
import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import { formatCurrency } from "@/shared/utils/formatters";
import type { DashboardStats, StageMixItem } from "../dashboard.types";

function getStatusLabel(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "Completada";
    case "PROCESSING":
    case "CONFIRMED":
      return "En proceso";
    case "PENDING":
      return "Pendiente";
    case "CANCELLED":
      return "Cancelada";
    default:
      return status;
  }
}

interface DashboardStageCapsulesCardProps {
  stageBreakdown: StageMixItem[];
  stats: DashboardStats;
}

interface StageCapsuleColumn {
  key: string;
  label: string;
  count: number;
  amount: number;
  tone: string;
}

export function DashboardStageCapsulesCard({
  stageBreakdown,
  stats,
}: DashboardStageCapsulesCardProps) {
  const [stageMode, setStageMode] = useState<"count" | "amount">("count");

  const columns = useMemo<StageCapsuleColumn[]>(() => {
    const byKey = new Map(stageBreakdown.map((item) => [item.key, item]));
    const pending = byKey.get("PENDING");
    const confirmed = byKey.get("CONFIRMED");
    const processing = byKey.get("PROCESSING");
    const completed = byKey.get("COMPLETED");

    const pendingCount = pending?.count ?? stats.pendingOrders;
    const pendingAmount = pending?.amount ?? 0;

    const inProgressCount =
      (processing?.count ?? 0) + (confirmed?.count ?? 0) ||
      stats.processingOrders;
    const inProgressAmount =
      (processing?.amount ?? 0) + (confirmed?.amount ?? 0);

    const completedCount = completed?.count ?? stats.completedOrders;
    const completedAmount = completed?.amount ?? 0;

    const cancelledCount = Math.max(
      0,
      stats.totalOrders - pendingCount - inProgressCount - completedCount,
    );

    return [
      {
        key: "PENDING",
        label: "Pendientes",
        count: pendingCount,
        amount: pendingAmount,
        tone: "var(--t-side-accent)",
      },
      {
        key: "PROCESSING",
        label: "En proceso",
        count: inProgressCount,
        amount: inProgressAmount,
        tone: "var(--t-accent-2)",
      },
      {
        key: "COMPLETED",
        label: "Completadas",
        count: completedCount,
        amount: completedAmount,
        tone: "var(--t-text)",
      },
      {
        key: "CANCELLED",
        label: "Canceladas",
        count: cancelledCount,
        amount: 0,
        tone: "var(--t-line-2)",
      },
    ];
  }, [stageBreakdown, stats]);

  const totalMetric = columns.reduce(
    (sum, col) => sum + (stageMode === "amount" ? col.amount : col.count),
    0,
  );

  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-4 min-w-0"
    >
      <div className="t-chead flex-wrap justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiBarChart2 className="size-4" />
          </span>
          <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
            Distribución por estado
          </h2>
        </div>

        <DashboardSegmented
          value={stageMode}
          onChange={setStageMode}
          ariaLabel="Modo de distribución"
          options={[
            { id: "count", label: "Cant." },
            { id: "amount", label: "Monto" },
          ]}
        />
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3 pt-1 flex-1 items-end">
        {columns.map((stage) => {
          const metricVal = stageMode === "amount" ? stage.amount : stage.count;
          const pct =
            totalMetric > 0 ? Math.round((metricVal / totalMetric) * 100) : 0;
          const fillHeight = metricVal > 0 ? Math.max(14, pct) : 0;

          return (
            <div
              key={stage.key}
              className="flex flex-col items-center text-center min-w-0"
            >
              <div className="t-cap" aria-hidden="true">
                <div
                  className="t-cap-fill"
                  style={{
                    height: `${fillHeight}%`,
                    backgroundColor: stage.tone,
                  }}
                />
              </div>
              <p className="mt-2.5 text-[17px] min-[1800px]:text-[20px] font-semibold leading-none tracking-[-0.02em] text-(--t-text) tabular-nums">
                {pct}%
              </p>
              <p className="mt-1 text-[13px] min-[1800px]:text-[14.5px] font-medium text-(--t-muted) truncate w-full">
                {stage.label}
              </p>
              <p className="mt-0.5 text-[12px] min-[1800px]:text-[13px] text-(--t-faint) truncate w-full tabular-nums">
                {stageMode === "amount"
                  ? formatCurrency(Math.round(stage.amount))
                  : `${stage.count} órd.`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface DashboardHotOrdersCardProps {
  topOrders: UnifiedOrder[];
}

export function DashboardHotOrdersCard({
  topOrders,
}: DashboardHotOrdersCardProps) {
  const maxTopTotal = Math.max(1, ...topOrders.map((o) => o.total));

  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between w-full min-w-0"
    >
      <div className="flex-1 flex flex-col min-w-0">
        <div className="t-chead justify-between gap-2.5 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiZap className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Órdenes destacadas
              </h2>
              <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                Mayor importe activo
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/orders?view=bench"
            className="t-link inline-flex items-center gap-1 shrink-0"
          >
            Tablero <FiArrowRight className="size-3.5" />
          </Link>
        </div>

        {topOrders.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-2">
            <p className="text-[15px] min-[1800px]:text-[16px] font-semibold text-(--t-text)">
              Sin órdenes activas
            </p>
            <p className="mt-1 text-[13px] min-[1800px]:text-[14px] text-(--t-muted) max-w-[30ch]">
              Las órdenes de mayor importe aparecerán aquí ordenadas por
              volumen.
            </p>
          </div>
        ) : (
          <div className="flex-1">
            {topOrders.map((order, idx) => {
              const barPct = Math.max(
                14,
                Math.round((order.total / maxTopTotal) * 100),
              );
              return (
                <Link
                  key={`hot-${order.type}-${order.id}`}
                  href="/dashboard/orders"
                  data-row
                  className="t-drow group min-w-0 rounded-xl px-1.5 -mx-1.5 transition-colors hover:bg-(--t-card-2)"
                >
                  <span className="w-6 text-[12px] font-bold text-(--t-muted) tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 min-w-0">
                      <span className="text-[14.5px] font-semibold text-(--t-text) truncate group-hover:underline">
                        {order.customerName}
                      </span>
                      <span className="text-[14px] font-semibold text-(--t-text) tabular-nums whitespace-nowrap shrink-0">
                        {order.total > 0
                          ? formatCurrency(order.total)
                          : "A cotizar"}
                      </span>
                    </div>

                    <div className="t-rank-bar" aria-hidden="true">
                      <i style={{ width: `${barPct}%` }} />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[12.5px] text-(--t-muted)">
                      <span className="truncate">
                        #{order.orderNumber} ·{" "}
                        {order.type === "PRODUCT" ? "Producto" : "Servicio"}
                      </span>
                      <span className="shrink-0">
                        {getStatusLabel(order.status)}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
