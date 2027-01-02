"use client";

import {
  FiBarChart2,
  FiDollarSign,
  FiPackage,
  FiShoppingCart,
  FiTrendingUp,
} from "react-icons/fi";
import type { ReportPeriod } from "@/features/reports/hooks/use-reports";
import DashboardSplineChart, {
  type DashboardSplinePoint,
} from "@/shared/ui/charts/dashboard-spline-chart";
import { formatCurrency } from "@/shared/utils/formatters";

export type HeroMetric = "revenue" | "orders" | "products" | "avg";

export interface PeriodSummary {
  revenue: number;
  orders: number;
  products: number;
  avg: number;
}

export interface ReportsHeroSectionProps {
  heroMetric: HeroMetric;
  onSelectMetric: (metric: HeroMetric) => void;
  period: ReportPeriod;
  periodSummary: PeriodSummary;
  splinePoints: DashboardSplinePoint[];
}

const PERIOD_LABELS: Record<ReportPeriod, string> = {
  "7d": "Últimos 7 días",
  "30d": "Últimos 30 días",
  quarter: "Último trimestre",
  year: "Último año",
};

export function ReportsHeroSection({
  heroMetric,
  onSelectMetric,
  period,
  periodSummary,
  splinePoints,
}: ReportsHeroSectionProps) {
  const metricOptions = [
    {
      id: "revenue",
      label: "Ingresos del período",
      value: formatCurrency(periodSummary.revenue),
      icon: FiDollarSign,
    },
    {
      id: "orders",
      label: "Órdenes registradas",
      value: periodSummary.orders.toLocaleString("es-AR"),
      icon: FiShoppingCart,
    },
    {
      id: "products",
      label: "Pedidos de productos",
      value: periodSummary.products.toLocaleString("es-AR"),
      icon: FiPackage,
    },
    {
      id: "avg",
      label: "Ticket promedio",
      value: formatCurrency(periodSummary.avg),
      icon: FiTrendingUp,
    },
  ] as const;

  const activeMetricObj =
    metricOptions.find((m) => m.id === heroMetric) ?? metricOptions[0];
  const ActiveIcon = activeMetricObj.icon;
  const maxBucketVal = Math.max(1, ...splinePoints.map((p) => p.current));
  const isCurrency = heroMetric === "revenue" || heroMetric === "avg";
  const isEmptySeries =
    splinePoints.length === 0 || splinePoints.every((pt) => pt.current === 0);

  return (
    <>
      <section className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="xl:col-span-8 flex min-w-0">
          <div
            data-card
            className="t-card-deep rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-3.5 w-full min-w-0 [--t-cobalt:var(--t-side-accent)] [--t-card:var(--t-deep)]"
          >
            <div className="t-chead flex-wrap justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="t-disc">
                  <ActiveIcon className="size-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                    {activeMetricObj.label}
                  </h2>
                  <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                    Evolución en el período seleccionado
                  </p>
                </div>
              </div>
              <span className="t-badge h-7! px-3! text-[12px]! font-semibold! shrink-0">
                {PERIOD_LABELS[period]}
              </span>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <i className="t-tick h-6!" aria-hidden="true" />
              <span className="text-[26px] sm:text-[30px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
                {activeMetricObj.value}
              </span>
            </div>

            <div className="relative w-full min-w-0 flex-1 flex items-center">
              <DashboardSplineChart
                points={splinePoints}
                modeKey={`${heroMetric}-${period}`}
                valueType={isCurrency ? "currency" : "count"}
                height={232}
                variant="deep"
                title={activeMetricObj.label}
              />
              {isEmptySeries && (
                <div className="pointer-events-none absolute inset-x-4 top-[42%] -translate-y-1/2 flex justify-center">
                  <span className="rounded-full bg-(--t-card-2) px-3.5 py-1.5 text-[12px] font-medium text-(--t-muted)">
                    Sin movimientos registrados en este período
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-medium text-(--t-muted)">
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded-full bg-(--t-side-accent) size-2" />
                {activeMetricObj.label}
              </span>
              <span className="text-[11.5px] text-(--t-muted) tabular-nums">
                {splinePoints.length}{" "}
                {splinePoints.length === 1 ? "intervalo" : "intervalos"}
              </span>
            </div>
          </div>
        </div>

        <aside
          data-card
          className="xl:col-span-4 t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-3.5 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiBarChart2 className="size-4" />
              </span>
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Métricas clave
              </h2>
            </div>
            <span className="text-[12px] font-semibold text-(--t-muted) shrink-0">
              {PERIOD_LABELS[period]}
            </span>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2 content-stretch">
            {metricOptions.map((item) => {
              const Icon = item.icon;
              const active = heroMetric === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectMetric(item.id)}
                  className={`flex items-center gap-3 w-full text-left rounded-[16px] px-3 py-2.5 transition-colors cursor-pointer min-w-0 ${
                    active ? "bg-(--t-card-2)" : "hover:bg-(--t-card-2)/70"
                  }`}
                >
                  <span
                    className={
                      active
                        ? "t-disc bg-(--t-primary)! text-(--t-on-primary)!"
                        : "t-disc"
                    }
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-(--t-text) truncate">
                      {item.label}
                    </p>
                    <p className="text-[14px] font-semibold text-(--t-muted) truncate tabular-nums mt-0.5">
                      {item.value}
                    </p>
                  </div>
                  <i
                    className={`t-tick h-6! shrink-0 ${active ? "" : "t-tick-muted opacity-35"}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-(--t-line) flex items-center justify-between gap-2 text-[12px] text-(--t-muted)">
            <span className="truncate">
              Seleccioná una métrica para actualizar el gráfico
            </span>
            <span className="t-badge tabular-nums shrink-0">
              {metricOptions.length}
            </span>
          </div>
        </aside>
      </section>

      <section data-card className="t-card rounded-[22px] p-4 md:p-5 min-w-0">
        <div className="t-chead justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiTrendingUp className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Detalle del período
              </h2>
              <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                Últimos registros de {activeMetricObj.label.toLowerCase()}
              </p>
            </div>
          </div>
          <span className="t-badge tabular-nums shrink-0">
            {Math.min(6, splinePoints.length)}
          </span>
        </div>
        {splinePoints.length === 0 ? (
          <p className="text-[13px] text-(--t-muted) py-4">
            Sin registros en el período seleccionado
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="t-table">
              <thead>
                <tr>
                  <th>Período</th>
                  <th>Valor</th>
                  <th>Participación</th>
                </tr>
              </thead>
              <tbody>
                {splinePoints.slice(-6).map((pt) => {
                  const share = Math.round((pt.current / maxBucketVal) * 100);
                  return (
                    <tr key={`row-${pt.key}`}>
                      <td className="font-semibold text-(--t-text)">
                        {pt.fullLabel}
                      </td>
                      <td className="font-semibold text-(--t-text) tabular-nums">
                        {isCurrency
                          ? formatCurrency(pt.current)
                          : pt.current.toLocaleString("es-AR")}
                      </td>
                      <td className="w-[45%] min-w-40">
                        <div className="flex items-center gap-3">
                          <div className="t-rank-bar flex-1">
                            <i
                              style={{
                                width: `${pt.current === 0 ? 0 : Math.max(4, share)}%`,
                              }}
                            />
                          </div>
                          <span className="text-[12px] text-(--t-muted) w-9 text-right tabular-nums">
                            {share}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
