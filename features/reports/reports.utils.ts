import type {
  HeroMetric,
  PeriodSummary,
} from "@/features/reports/components/reports-hero-section";
import type {
  ReportPeriod,
  ReportsSummaryResponse,
} from "@/features/reports/hooks/use-reports";
import type { DashboardSplinePoint } from "@/shared/ui/charts/dashboard-spline-chart";

export const METRIC_CSV_COLUMNS: Record<HeroMetric, string> = {
  revenue: "Ingresos",
  orders: "Órdenes",
  products: "Pedidos de productos",
  avg: "Ticket promedio",
};

export function buildReportSplineData(
  summary: ReportsSummaryResponse | null,
  period: ReportPeriod,
  heroMetric: HeroMetric,
): { splinePoints: DashboardSplinePoint[]; periodSummary: PeriodSummary } {
  const series = summary?.timeSeries ?? [];
  const productOrdersCount =
    summary?.byType.find((t) => t.type === "PRODUCT")?.count ?? 0;

  const splinePoints: DashboardSplinePoint[] = series.map((pt, idx) => {
    const d = new Date(pt.bucket);
    const valid = !Number.isNaN(d.getTime());
    const label = valid
      ? period === "year"
        ? d.toLocaleDateString("es-AR", { month: "short" })
        : d.toLocaleDateString("es-AR", { day: "numeric", month: "short" })
      : pt.bucket;
    const fullLabel = valid
      ? period === "year"
        ? d.toLocaleDateString("es-AR", { month: "long", year: "numeric" })
        : d.toLocaleDateString("es-AR", {
            weekday: "short",
            day: "numeric",
            month: "short",
          })
      : pt.bucket;

    let current = Math.round(pt.revenue);
    if (heroMetric === "orders" || heroMetric === "products") {
      current = pt.ordersCount;
    } else if (heroMetric === "avg") {
      current =
        pt.ordersCount > 0 ? Math.round(pt.revenue / pt.ordersCount) : 0;
    }

    return {
      key: `${pt.bucket}-${idx}`,
      label,
      fullLabel,
      current,
      previous: 0,
      count: pt.ordersCount,
    };
  });

  return {
    splinePoints,
    periodSummary: {
      revenue: summary?.accounting.totalRevenue ?? 0,
      orders: summary?.accounting.ordersCount ?? 0,
      products: productOrdersCount,
      avg: summary?.accounting.averageTicket ?? 0,
    },
  };
}
