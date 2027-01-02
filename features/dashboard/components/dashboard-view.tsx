"use client";

import { useMemo, useRef } from "react";
import { useDashboardStats } from "@/features/dashboard/hooks/use-dashboard-stats";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import type { DayChecklistItem } from "../dashboard.types";
import { formatRelativeTime } from "../dashboard-stats.utils";
import { DashboardActivityChartCard } from "./dashboard-activity-chart-card";
import { DashboardBottomFeeds } from "./dashboard-bottom-feeds";
import { DashboardDayChecklist } from "./dashboard-day-checklist";
import {
  DashboardActiveOrdersCard,
  DashboardCollectionsRingCard,
  DashboardPageHeader,
  DashboardRevenueAccentCard,
} from "./dashboard-hero-bento";
import {
  DashboardHotOrdersCard,
  DashboardStageCapsulesCard,
} from "./dashboard-hot-orders-and-stages";
import { DashboardPinnedDatasets } from "./dashboard-pinned-datasets";

export default function DashboardView() {
  const { company } = useCompanySettings();
  const {
    stats,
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
  } = useDashboardStats();

  const containerRef = useRef<HTMLDivElement>(null);
  useDashboardEntrance(containerRef, [loading]);

  const paidPercent =
    stats.totalRevenue > 0
      ? Math.min(
          100,
          Math.round((stats.paidRevenue / stats.totalRevenue) * 100),
        )
      : 0;

  const topOrders = useMemo(
    () =>
      [...unifiedOrders]
        .filter((o) => o.status !== "CANCELLED")
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
    [unifiedOrders],
  );

  const dayChecklist = useMemo<DayChecklistItem[]>(() => {
    const items: DayChecklistItem[] = [];
    for (const order of pendingQueue.slice(0, 3)) {
      items.push({
        id: `ord-${order.type}-${order.id}`,
        title: `Gestionar #${order.orderNumber} · ${order.customerName}`,
        meta: `${order.type === "PRODUCT" ? "Producto" : "Servicio"} · ${formatRelativeTime(order.createdAt)}`,
        href: "/dashboard/orders",
      });
    }
    for (const att of attentionItems.slice(0, 2)) {
      items.push({
        id: `att-${att.id}`,
        title: att.title,
        meta: att.subtitle,
        href: att.href,
      });
    }
    return items.slice(0, 4);
  }, [pendingQueue, attentionItems]);

  if (loading) {
    return <DashboardPageSkeleton />;
  }

  if (error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar el resumen del panel"
        description={error}
        onRetry={() => void refetch()}
      />
    );
  }

  const totalPendingAll = stats.pendingOrders + stats.pendingServiceOrders;

  return (
    <div ref={containerRef} className="space-y-3.5 min-[1800px]:space-y-4">
      <DashboardPageHeader stats={stats} totalPendingAll={totalPendingAll} />

      <section className="grid grid-cols-1 gap-3.5 min-[1800px]:gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8 flex min-w-0">
          <DashboardActivityChartCard
            stats={stats}
            paidPercent={paidPercent}
            hourlyActivity={hourlyActivity}
            daily14Activity={daily14Activity}
          />
        </div>
        <div className="xl:col-span-4 grid grid-cols-1 gap-3.5 min-[1800px]:gap-4 md:grid-cols-2 xl:flex xl:flex-col min-w-0">
          <DashboardRevenueAccentCard
            stats={stats}
            paidPercent={paidPercent}
            sparklineRevenue={sparklineRevenue}
          />
          <DashboardDayChecklist items={dayChecklist} />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3.5 min-[1800px]:gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DashboardCollectionsRingCard
          stats={stats}
          paidPercent={paidPercent}
          loading={loading}
        />
        <DashboardStageCapsulesCard
          stageBreakdown={stageBreakdown}
          stats={stats}
        />
        <DashboardActiveOrdersCard
          stats={stats}
          totalPendingAll={totalPendingAll}
          sparklineOrders={sparklineOrders}
        />
      </section>

      <section className="grid grid-cols-1 gap-3.5 min-[1800px]:gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5 flex min-w-0">
          <DashboardHotOrdersCard topOrders={topOrders} />
        </div>
        <div className="xl:col-span-7 min-w-0">
          <DashboardBottomFeeds
            recentOrders={recentOrders}
            lowStockList={lowStockList}
            lowStockThreshold={company.lowStockThreshold}
          />
        </div>
      </section>

      <DashboardPinnedDatasets />
    </div>
  );
}
