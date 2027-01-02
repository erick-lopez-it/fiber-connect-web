"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchDashboardSummaryCached } from "@/features/dashboard/context/shell-badges-context";
import { useProductOrders } from "@/features/orders/hooks/use-product-orders";
import { useServiceOrders } from "@/features/orders/hooks/use-service-orders";
import type { UnifiedOrder } from "@/features/orders/orders.types";
import {
  productOrderToUnified,
  serviceOrderToUnified,
} from "@/features/orders/orders.utils";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type {
  AttentionItem,
  DashboardChartPoint,
  DashboardLowStockProduct,
  DashboardStats,
  DashboardSummaryResponse,
  StageMixItem,
} from "../dashboard.types";
import {
  buildAttentionItems,
  buildPendingQueue,
  buildStageBreakdown,
  computeDashboardStats,
  mapSeriesToChartPoints,
} from "../dashboard-stats.utils";

export type {
  AttentionItem,
  DashboardChartPoint,
  DashboardLowStockProduct,
  DashboardStats,
  DashboardSummaryResponse,
  StageMixItem,
};

export function useDashboardStats() {
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const userId = user?.id ?? "";
  const canAccessDashboard = canAccess(user?.role, "dashboard");
  const canAccessOrders = canAccess(user?.role, "orders");

  const {
    orders: productOrders,
    loading: ordersLoading,
    error: productOrdersError,
    refetch: refetchProductOrders,
  } = useProductOrders({ autoFetch: canAccessOrders });
  const {
    orders: serviceOrders,
    loading: serviceOrdersLoading,
    error: serviceOrdersError,
    refetch: refetchServiceOrders,
  } = useServiceOrders({ autoFetch: canAccessOrders });
  const { company } = useCompanySettings();
  const lowStockThreshold = company.lowStockThreshold;

  const [summary14d, setSummary14d] = useState<DashboardSummaryResponse | null>(
    null,
  );
  const [summary24h, setSummary24h] = useState<DashboardSummaryResponse | null>(
    null,
  );
  const [summaryLoading, setSummaryLoading] = useState(canAccessDashboard);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!canAccessDashboard) {
      setSummary14d(null);
      setSummary24h(null);
      setSummaryError(null);
      setSummaryLoading(false);
      return;
    }
    let active = true;
    setSummaryLoading(true);
    setSummaryError(null);
    const force = reloadTick > 0;

    Promise.all([
      fetchDashboardSummaryCached(userId, "14d", { force }),
      fetchDashboardSummaryCached(userId, "24h", { force }),
    ])
      .then(([res14d, res24h]) => {
        if (!active) return;
        setSummary14d(res14d);
        setSummary24h(res24h);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setSummaryError(
          getErrorMessage(err, "No pudimos cargar el resumen del panel"),
        );
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canAccessDashboard, userId, reloadTick]);

  const refetch = useCallback(async () => {
    setReloadTick((t) => t + 1);
    if (canAccessOrders) {
      await Promise.all([refetchProductOrders(), refetchServiceOrders()]);
    }
  }, [canAccessOrders, refetchProductOrders, refetchServiceOrders]);

  const loading =
    summaryLoading ||
    (canAccessOrders && (ordersLoading || serviceOrdersLoading));
  const error =
    summaryError ??
    (canAccessOrders ? (productOrdersError ?? serviceOrdersError) : null) ??
    null;

  const unifiedOrders = useMemo<UnifiedOrder[]>(() => {
    const p = (productOrders ?? []).map(productOrderToUnified);
    const s = (serviceOrders ?? []).map(serviceOrderToUnified);
    return [...p, ...s].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [productOrders, serviceOrders]);

  const stats = useMemo<DashboardStats>(
    () => computeDashboardStats(summary14d, unifiedOrders, serviceOrders),
    [summary14d, unifiedOrders, serviceOrders],
  );

  const daily14Activity = useMemo<DashboardChartPoint[]>(
    () => (summary14d ? mapSeriesToChartPoints(summary14d.series, false) : []),
    [summary14d],
  );

  const hourlyActivity = useMemo<DashboardChartPoint[]>(
    () => (summary24h ? mapSeriesToChartPoints(summary24h.series, true) : []),
    [summary24h],
  );

  const { sparklineRevenue, sparklineOrders } = useMemo(() => {
    const recent = daily14Activity.slice(-10);
    return {
      sparklineRevenue: recent.map((pt) => pt.current),
      sparklineOrders: recent.map((pt) => pt.ordersCount),
    };
  }, [daily14Activity]);

  const recentOrders = useMemo(
    () => unifiedOrders.slice(0, 6),
    [unifiedOrders],
  );

  const pendingQueue = useMemo(
    () => buildPendingQueue(unifiedOrders),
    [unifiedOrders],
  );

  const lowStockList = useMemo<DashboardLowStockProduct[]>(
    () => summary14d?.attentionItems.lowStockList ?? [],
    [summary14d],
  );

  const attentionItems = useMemo<AttentionItem[]>(
    () => buildAttentionItems(summary14d, stats, lowStockThreshold),
    [summary14d, stats, lowStockThreshold],
  );

  const stageBreakdown = useMemo<StageMixItem[]>(
    () => buildStageBreakdown(summary14d),
    [summary14d],
  );

  return {
    stats,
    summary: summary14d,
    loading,
    error,
    refetch,
    unifiedOrders,
    hourlyActivity,
    daily14Activity,
    stageBreakdown,
    sparklineRevenue,
    sparklineOrders,
    recentOrders,
    pendingQueue,
    lowStockList,
    attentionItems,
  };
}
