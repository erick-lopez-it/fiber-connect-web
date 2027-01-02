"use client";

import { useMemo, useState } from "react";
import { FiActivity } from "react-icons/fi";
import DashboardSplineChart, {
  type DashboardSplinePoint,
} from "@/shared/ui/charts/dashboard-spline-chart";
import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import { formatCurrency } from "@/shared/utils/formatters";
import type { DashboardChartPoint, DashboardStats } from "../dashboard.types";

interface DashboardActivityChartCardProps {
  stats: DashboardStats;
  paidPercent: number;
  hourlyActivity: DashboardChartPoint[];
  daily14Activity: DashboardChartPoint[];
}

export function DashboardActivityChartCard({
  stats,
  paidPercent,
  hourlyActivity,
  daily14Activity,
}: DashboardActivityChartCardProps) {
  const [chartMetric, setChartMetric] = useState<"revenue" | "orders">(
    "revenue",
  );
  const [chartRange, setChartRange] = useState<"14d" | "hourly">("14d");

  const splinePoints = useMemo<DashboardSplinePoint[]>(() => {
    const source = chartRange === "hourly" ? hourlyActivity : daily14Activity;
    return source.map((pt) => ({
      key: pt.key,
      label: pt.label,
      fullLabel: pt.fullLabel,
      current: chartMetric === "revenue" ? pt.current : pt.ordersCount,
      previous: chartMetric === "revenue" ? pt.previous : 0,
      count: pt.ordersCount,
    }));
  }, [chartRange, chartMetric, hourlyActivity, daily14Activity]);

  const isEmptySeries =
    splinePoints.length === 0 ||
    splinePoints.every((pt) => pt.current === 0 && pt.previous === 0);

  return (
    <div
      data-card
      className="t-card-deep rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-3.5 w-full min-w-0 [--t-cobalt:var(--t-side-accent)] [--t-card:var(--t-deep)]"
    >
      <div className="t-chead flex-wrap justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="t-disc">
            <FiActivity className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
              {chartMetric === "revenue"
                ? "Evolución de ingresos"
                : "Evolución de órdenes"}
            </h2>
            <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
              Comparativa con el período anterior
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <DashboardSegmented
            value={chartMetric}
            onChange={setChartMetric}
            ariaLabel="Métrica principal"
            options={[
              { id: "revenue", label: "Ingresos" },
              { id: "orders", label: "Órdenes" },
            ]}
          />
          <DashboardSegmented
            value={chartRange}
            onChange={setChartRange}
            ariaLabel="Rango de tiempo"
            options={[
              { id: "14d", label: "14D" },
              { id: "hourly", label: "Hoy" },
            ]}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <i className="t-tick h-6!" aria-hidden="true" />
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[30px] sm:text-[34px] min-[1800px]:text-[40px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
                {chartMetric === "revenue"
                  ? formatCurrency(stats.paidRevenue)
                  : stats.paidOrders}
              </span>
              <span className="text-[13.5px] min-[1800px]:text-[15px] font-medium text-(--t-muted) whitespace-nowrap">
                {chartMetric === "revenue" ? "cobrado" : "pagadas"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <i className="t-tick t-tick-2 h-6!" aria-hidden="true" />
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[30px] sm:text-[34px] min-[1800px]:text-[40px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
                {chartMetric === "revenue"
                  ? formatCurrency(stats.pendingRevenue)
                  : stats.totalOrders}
              </span>
              <span className="text-[13.5px] min-[1800px]:text-[15px] font-medium text-(--t-muted) whitespace-nowrap">
                {chartMetric === "revenue" ? "pendiente" : "totales"}
              </span>
            </div>
          </div>
        </div>

        <span className="t-badge h-7! px-3! text-[12px]! font-semibold! shrink-0">
          {paidPercent}% cobrado
        </span>
      </div>

      <div className="relative w-full min-w-0 flex-1 flex items-center">
        <DashboardSplineChart
          points={splinePoints}
          modeKey={`${chartMetric}-${chartRange}`}
          valueType={chartMetric === "revenue" ? "currency" : "count"}
          height={240}
          variant="deep"
          title="Evolución de ingresos y órdenes"
        />
        {isEmptySeries && (
          <div className="pointer-events-none absolute inset-x-4 top-[42%] -translate-y-1/2 flex justify-center">
            <span className="rounded-full bg-(--t-card-2) px-4 py-2 text-[13px] font-medium text-(--t-muted)">
              Sin movimientos registrados en este período
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] min-[1800px]:text-[14px] font-medium text-(--t-muted)">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-full bg-(--t-side-accent) size-2" />
            Actual
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-(--t-accent-2)" />
            Anterior
          </span>
        </div>
        <span className="text-[13px] min-[1800px]:text-[14px] text-(--t-muted)">
          {chartRange === "14d" ? "Últimos 14 días" : "Últimas 24 horas"}
        </span>
      </div>
    </div>
  );
}
