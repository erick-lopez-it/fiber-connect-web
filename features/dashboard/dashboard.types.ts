import type { OrderStatus } from "@/shared/types/orders.types";

export interface DashboardChartPoint {
  key: string;
  label: string;
  fullLabel: string;
  current: number;
  previous: number;
  ordersCount: number;
  isHighlight: boolean;
}

export interface StageMixItem {
  key: string;
  label: string;
  amount: number;
  count: number;
}

export interface AttentionItem {
  id: string;
  severity: "bad" | "warn" | "hl";
  title: string;
  subtitle: string;
  href: string;
  ctaLabel: string;
}

export interface DashboardLowStockProduct {
  id: string;
  name: string;
  stock: number;
  price: number;
}

export interface DayChecklistItem {
  id: string;
  title: string;
  meta: string;
  href: string;
}

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalServices: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  pendingOrders: number;
  processingOrders: number;
  totalRevenue: number;
  activeProducts: number;
  activeServices: number;
  totalServiceOrders: number;
  pendingServiceOrders: number;
  totalAllOrders: number;
  completedOrders: number;
  paidOrders: number;
  paidRevenue: number;
  pendingRevenue: number;
  averageOrderValue: number;
  completionRate: number;
  paymentRate: number;
  revenueDeltaPercent: number | null;
  ordersDeltaPercent: number | null;
}

export interface DashboardSummaryResponse {
  range: "24h" | "7d" | "14d" | "30d" | "90d";
  kpis: {
    totalRevenue: number;
    paidRevenue: number;
    pendingRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    averageTicket: number;
    activeProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    activeServices: number;
    pendingQuotes: number;
    totalCustomers: number;
    revenueDeltaPercent: number | null;
    ordersDeltaPercent: number | null;
  };
  series: Array<{
    bucket: string;
    revenue: number;
    ordersCount: number;
  }>;
  stageBreakdown: Array<{
    status: OrderStatus;
    count: number;
    total: number;
  }>;
  attentionItems: {
    unpaidConfirmedOrders: Array<{
      id: string;
      orderNumber: string;
      customerName: string;
      total: number;
      createdAt: string;
    }>;
    lowStockList: DashboardLowStockProduct[];
    expiringQuotes: Array<{
      id: string;
      quoteNumber: string;
      customerName: string;
      validUntil: string;
      total: number;
    }>;
    todayScheduledServices: Array<{
      id: string;
      orderNumber: string;
      customerName: string;
      serviceName: string | null;
      preferredTime: string | null;
    }>;
  };
}
