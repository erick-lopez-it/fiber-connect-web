"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiGet } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  downloadServerExport,
  type ExportFormat,
  type ServerExportKind,
} from "@/shared/utils/server-export";
import type { ReportStats } from "../reports.types";

export { downloadServerExport, type ExportFormat, type ServerExportKind };

export type ReportPeriod = "7d" | "30d" | "quarter" | "year";
export type ServerCsvKind = ServerExportKind;
export type EntityCsvKind = Exclude<ServerCsvKind, "audit">;

export interface DownloadServerCsvOptions {
  includeCustomFields?: boolean;
}

export interface ReportsSummaryResponse {
  period: {
    from: string;
    to: string;
    groupBy: "day" | "week" | "month";
  };
  accounting: {
    totalRevenue: number;
    paidRevenue: number;
    unpaidRevenue: number;
    ordersCount: number;
    cancelledCount: number;
    completedCount?: number;
    pendingCount?: number;
    pendingOrders?: number;
    averageTicket: number;
  };
  previousPeriodComparison: {
    previousRevenue: number;
    previousOrdersCount: number;
    revenueDeltaPercent: number;
  };
  byPaymentMethod: Array<{
    paymentMethod: string;
    count: number;
    total: number;
  }>;
  byType: Array<{
    type: string;
    count: number;
    total: number;
  }>;
  topProducts: Array<{
    productId: string;
    productName: string;
    units: number;
    revenue: number;
  }>;
  topServices: Array<{
    serviceId: string | null;
    serviceName: string;
    count: number;
    revenue: number;
  }>;
  timeSeries: Array<{
    bucket: string;
    revenue: number;
    paidRevenue: number;
    ordersCount: number;
  }>;
  activeCatalogCounts: {
    products: number;
    services: number;
    lowStockProducts?: number;
  };
}

interface UseReportsReturn {
  stats: ReportStats;
  summary: ReportsSummaryResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

const PERIOD_CONFIG: Record<
  ReportPeriod,
  { days: number; groupBy: "day" | "week" | "month" }
> = {
  "7d": { days: 7, groupBy: "day" },
  "30d": { days: 30, groupBy: "day" },
  quarter: { days: 90, groupBy: "week" },
  year: { days: 365, groupBy: "month" },
};

const EMPTY_STATS: ReportStats = {
  totalRevenue: 0,
  paidRevenue: 0,
  pendingRevenue: 0,
  totalOrders: 0,
  completedOrders: 0,
  pendingOrders: 0,
  cancelledOrders: 0,
  totalProducts: 0,
  lowStockProducts: 0,
  totalServices: 0,
  averageOrderValue: 0,
  completionRate: 0,
  paymentRate: 0,
};

export async function downloadServerCsv(
  kind: ServerCsvKind,
  options?: DownloadServerCsvOptions,
): Promise<void> {
  return downloadServerExport(kind, "csv", options);
}

export function useReports(period: ReportPeriod = "30d"): UseReportsReturn {
  const [summary, setSummary] = useState<ReportsSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const cfg = PERIOD_CONFIG[period] ?? PERIOD_CONFIG["30d"];
    const toDate = new Date();
    const fromDate = new Date(toDate.getTime() - cfg.days * 86_400_000);
    const params = new URLSearchParams({
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
      groupBy: cfg.groupBy,
    });
    const _tick = reloadTick;

    setIsLoading(true);
    setError(null);

    apiGet<ReportsSummaryResponse>(
      `${API_CONFIG.ENDPOINTS.REPORTS}?${params.toString()}`,
    )
      .then((res) => {
        if (!active) return;
        setSummary(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(getErrorMessage(err, "No pudimos cargar los reportes"));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [period, reloadTick]);

  const stats = useMemo((): ReportStats => {
    if (!summary) return EMPTY_STATS;

    const a = summary.accounting;
    const activeOrders = Math.max(0, a.ordersCount - a.cancelledCount);
    const pendingOrders = a.pendingOrders ?? a.pendingCount ?? 0;
    const completedOrders =
      a.completedCount ?? Math.max(0, activeOrders - pendingOrders);
    const paymentRate =
      a.totalRevenue > 0 ? (a.paidRevenue / a.totalRevenue) * 100 : 0;

    return {
      totalRevenue: a.totalRevenue,
      paidRevenue: a.paidRevenue,
      pendingRevenue: a.unpaidRevenue,
      totalOrders: a.ordersCount,
      completedOrders,
      pendingOrders,
      cancelledOrders: a.cancelledCount,
      totalProducts: summary.activeCatalogCounts.products,
      lowStockProducts: summary.activeCatalogCounts.lowStockProducts ?? 0,
      totalServices: summary.activeCatalogCounts.services,
      averageOrderValue: a.averageTicket,
      completionRate:
        a.ordersCount > 0 ? (completedOrders / a.ordersCount) * 100 : 0,
      paymentRate,
    };
  }, [summary]);

  return { stats, summary, isLoading, error, refetch };
}
