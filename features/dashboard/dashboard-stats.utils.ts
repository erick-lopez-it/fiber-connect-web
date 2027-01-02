import type { UnifiedOrder } from "@/features/orders/orders.types";
import type { OrderStatus } from "@/shared/types/orders.types";
import type {
  AttentionItem,
  DashboardChartPoint,
  DashboardStats,
  DashboardSummaryResponse,
  StageMixItem,
} from "./dashboard.types";

export const DEFAULT_DASHBOARD_STATS: DashboardStats = {
  totalProducts: 0,
  totalOrders: 0,
  totalServices: 0,
  lowStockProducts: 0,
  outOfStockProducts: 0,
  pendingOrders: 0,
  processingOrders: 0,
  totalRevenue: 0,
  activeProducts: 0,
  activeServices: 0,
  totalServiceOrders: 0,
  pendingServiceOrders: 0,
  totalAllOrders: 0,
  completedOrders: 0,
  paidOrders: 0,
  paidRevenue: 0,
  pendingRevenue: 0,
  averageOrderValue: 0,
  completionRate: 0,
  paymentRate: 0,
  revenueDeltaPercent: null,
  ordersDeltaPercent: null,
};

const STAGE_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendientes",
  CONFIRMED: "Confirmadas",
  PROCESSING: "En proceso",
  COMPLETED: "Completadas",
  CANCELLED: "Canceladas",
};

const pluralize = (count: number, singular: string, plural: string) =>
  `${count} ${count === 1 ? singular : plural}`;

export function formatRelativeTime(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.floor(hours / 24)} d`;
}

export function mapSeriesToChartPoints(
  series: DashboardSummaryResponse["series"],
  hourly: boolean,
): DashboardChartPoint[] {
  return series.map((pt, idx) => {
    const date = new Date(pt.bucket);
    const valid = !Number.isNaN(date.getTime());
    const isLatest = idx === series.length - 1;
    const label = hourly
      ? valid
        ? `${date.getHours()}h`
        : pt.bucket
      : isLatest
        ? "Hoy"
        : valid
          ? date.toLocaleDateString("es-AR", {
              day: "numeric",
              month: "short",
            })
          : pt.bucket;
    const fullLabel = valid
      ? hourly
        ? `Hoy ${String(date.getHours()).padStart(2, "0")}:00`
        : date.toLocaleDateString("es-AR", {
            weekday: "short",
            day: "numeric",
            month: "short",
          })
      : pt.bucket;

    return {
      key: pt.bucket,
      label,
      fullLabel,
      current: pt.revenue,
      previous: 0,
      ordersCount: pt.ordersCount,
      isHighlight: isLatest,
    };
  });
}

export function computeDashboardStats(
  summary14d: DashboardSummaryResponse | null,
  unifiedOrders: UnifiedOrder[],
  serviceOrders: ReadonlyArray<{ status: string }> | null | undefined,
): DashboardStats {
  if (!summary14d) return DEFAULT_DASHBOARD_STATS;

  const k = summary14d.kpis;
  const activeOrders = Math.max(0, k.totalOrders - k.cancelledOrders);
  const processingCount = summary14d.stageBreakdown
    .filter((s) => s.status === "PROCESSING" || s.status === "CONFIRMED")
    .reduce((acc, s) => acc + s.count, 0);
  const paidOrdersCount = unifiedOrders.filter(
    (o) => o.isPaid && o.status !== "CANCELLED",
  ).length;
  const pendingSvcCount = (serviceOrders ?? []).filter(
    (o) => o.status === "PENDING",
  ).length;

  return {
    totalProducts: k.activeProducts,
    totalOrders: k.totalOrders,
    totalServices: k.activeServices,
    lowStockProducts: k.lowStockProducts,
    outOfStockProducts: k.outOfStockProducts,
    pendingOrders: k.pendingOrders,
    processingOrders: processingCount,
    totalRevenue: k.totalRevenue,
    activeProducts: k.activeProducts,
    activeServices: k.activeServices,
    totalServiceOrders: (serviceOrders ?? []).length,
    pendingServiceOrders: pendingSvcCount,
    totalAllOrders: k.totalOrders,
    completedOrders: k.completedOrders,
    paidOrders: paidOrdersCount,
    paidRevenue: k.paidRevenue,
    pendingRevenue: k.pendingRevenue,
    averageOrderValue: k.averageTicket,
    completionRate:
      activeOrders > 0 ? (k.completedOrders / activeOrders) * 100 : 0,
    paymentRate:
      k.totalRevenue > 0 ? (k.paidRevenue / k.totalRevenue) * 100 : 0,
    revenueDeltaPercent: k.revenueDeltaPercent,
    ordersDeltaPercent: k.ordersDeltaPercent,
  };
}

export function buildPendingQueue(
  unifiedOrders: UnifiedOrder[],
): UnifiedOrder[] {
  return [...unifiedOrders]
    .filter((o) => o.status === "PENDING" || o.status === "PROCESSING")
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    )
    .slice(0, 5);
}

export function buildAttentionItems(
  summary14d: DashboardSummaryResponse | null,
  stats: DashboardStats,
  lowStockThreshold: number,
): AttentionItem[] {
  if (!summary14d) return [];
  const items: AttentionItem[] = [];
  const {
    unpaidConfirmedOrders,
    expiringQuotes,
    todayScheduledServices,
    lowStockList: serverLowStock,
  } = summary14d.attentionItems;

  if (stats.outOfStockProducts > 0) {
    items.push({
      id: "out-of-stock",
      severity: "bad",
      title: pluralize(
        stats.outOfStockProducts,
        "producto sin stock",
        "productos sin stock",
      ),
      subtitle: "Requiere reposición inmediata",
      href: "/dashboard/products?filter=out-of-stock",
      ctaLabel: "Revisar",
    });
  }

  if (stats.lowStockProducts > 0 || serverLowStock.length > 0) {
    const count = stats.lowStockProducts || serverLowStock.length;
    items.push({
      id: "low-stock",
      severity: "warn",
      title: pluralize(
        count,
        "producto con stock bajo",
        "productos con stock bajo",
      ),
      subtitle: `Por debajo de ${lowStockThreshold} unidades`,
      href: "/dashboard/products?filter=low-stock",
      ctaLabel: "Reponer",
    });
  }

  if (unpaidConfirmedOrders.length > 0) {
    items.push({
      id: "unpaid-confirmed",
      severity: "warn",
      title: pluralize(
        unpaidConfirmedOrders.length,
        "orden confirmada sin pago",
        "órdenes confirmadas sin pago",
      ),
      subtitle: `Próxima: #${unpaidConfirmedOrders[0].orderNumber}`,
      href: "/dashboard/orders",
      ctaLabel: "Cobrar",
    });
  }

  if (expiringQuotes.length > 0) {
    items.push({
      id: "expiring-quotes",
      severity: "hl",
      title: pluralize(
        expiringQuotes.length,
        "presupuesto por vencer",
        "presupuestos por vencer",
      ),
      subtitle: `#${expiringQuotes[0].quoteNumber} · ${expiringQuotes[0].customerName}`,
      href: "/dashboard/quotes",
      ctaLabel: "Ver",
    });
  }

  if (todayScheduledServices.length > 0) {
    items.push({
      id: "today-visits",
      severity: "hl",
      title: pluralize(
        todayScheduledServices.length,
        "visita agendada hoy",
        "visitas agendadas hoy",
      ),
      subtitle: todayScheduledServices[0].customerName,
      href: "/dashboard/schedule",
      ctaLabel: "Agenda",
    });
  }

  return items.slice(0, 5);
}

export function buildStageBreakdown(
  summary14d: DashboardSummaryResponse | null,
): StageMixItem[] {
  if (!summary14d) return [];
  const order: OrderStatus[] = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "COMPLETED",
  ];
  const byStatus = new Map(
    summary14d.stageBreakdown.map((item) => [item.status, item]),
  );
  return order
    .map((status) => {
      const entry = byStatus.get(status);
      return {
        key: status,
        label: STAGE_LABELS[status],
        amount: entry?.total ?? 0,
        count: entry?.count ?? 0,
      };
    })
    .filter((s) => s.count > 0 || s.key !== "CONFIRMED");
}
