"use client";

import { useSearchParams } from "next/navigation";
import {
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useUnifiedOrders } from "@/features/orders/hooks/use-unified-orders";
import { ReportsBreakdownCards } from "@/features/reports/components/reports-breakdown-cards";
import { ReportsFunnelHeatmap } from "@/features/reports/components/reports-funnel-heatmap";
import {
  type HeroMetric,
  ReportsHeroSection,
} from "@/features/reports/components/reports-hero-section";
import { ReportsPerformanceTab } from "@/features/reports/components/reports-performance-tab";
import {
  downloadServerExport,
  type ExportFormat,
  type ReportPeriod,
  type ServerExportKind,
  useReports,
} from "@/features/reports/hooks/use-reports";
import {
  buildReportSplineData,
  METRIC_CSV_COLUMNS,
} from "@/features/reports/reports.utils";
import { useSession } from "@/shared/auth/session-context";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardSegmented, DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { downloadStructuredCsv } from "@/shared/utils/csv-export";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { formatCurrency } from "@/shared/utils/formatters";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";

type ReportTab = "summary" | "analytics" | "performance";

const PERIOD_DAYS: Record<ReportPeriod, number> = {
  "7d": 7,
  "30d": 30,
  quarter: 90,
  year: 365,
};

export interface ReportsViewProps {
  analyticsSlot?: ReactNode;
}

function ReportsViewInner({ analyticsSlot }: ReportsViewProps) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const prevTabParamRef = useRef(tabParam);
  const { user } = useSession();
  const [activeTab, setActiveTab] = useState<ReportTab>(() => {
    const tab = searchParams.get("tab");
    return tab === "analytics" || tab === "performance" || tab === "summary"
      ? tab
      : "summary";
  });
  const [period, setPeriod] = useState<ReportPeriod>(() => {
    const range = searchParams.get("range");
    return range === "7d" ||
      range === "30d" ||
      range === "quarter" ||
      range === "year"
      ? range
      : "30d";
  });
  const [heroMetric, setHeroMetric] = useState<HeroMetric>("revenue");
  const [downloadingKind, setDownloadingKind] =
    useState<ServerExportKind | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const { stats, summary, isLoading, error, refetch } = useReports(period);
  const { unifiedOrders } = useUnifiedOrders();
  const containerRef = useRef<HTMLDivElement>(null);

  useUrlQuerySync(
    { tab: activeTab, range: period },
    { tab: "summary", range: "30d" },
  );

  useEffect(() => {
    if (prevTabParamRef.current === tabParam) return;
    prevTabParamRef.current = tabParam;
    if (tabParam === "analytics" || tabParam === "performance") {
      setActiveTab(tabParam);
    } else {
      setActiveTab("summary");
    }
  }, [tabParam]);

  useDashboardEntrance(containerRef, [isLoading, activeTab]);

  const { splinePoints, periodSummary } = useMemo(
    () => buildReportSplineData(summary, period, heroMetric),
    [summary, period, heroMetric],
  );

  const periodOrders = useMemo(() => {
    const toMs = summary?.period.to
      ? Date.parse(summary.period.to)
      : Date.now();
    const fromMs = summary?.period.from
      ? Date.parse(summary.period.from)
      : toMs - PERIOD_DAYS[period] * 86_400_000;
    if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) {
      return unifiedOrders;
    }
    return unifiedOrders.filter((order) => {
      const ts = Date.parse(order.createdAt);
      return Number.isFinite(ts) && ts >= fromMs && ts <= toMs;
    });
  }, [unifiedOrders, summary?.period.from, summary?.period.to, period]);

  if (isLoading) return <DashboardPageSkeleton />;

  if (error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar los reportes"
        description={error}
        onRetry={refetch}
      />
    );
  }

  const reportColumns: ExportColumn[] = [
    { key: "period", label: "Período", type: "text", width: 22 },
    {
      key: "value",
      label: METRIC_CSV_COLUMNS[heroMetric],
      type:
        heroMetric === "revenue" || heroMetric === "avg"
          ? "currency"
          : "integer",
      sumTotal:
        heroMetric === "revenue" ||
        heroMetric === "orders" ||
        heroMetric === "products",
    },
    {
      key: "ordersCount",
      label: "Órdenes totales",
      type: "integer",
      sumTotal: true,
    },
  ];

  const buildReportRows = () =>
    splinePoints.map((pt) => ({
      period: pt.fullLabel,
      value: pt.current,
      ordersCount: pt.count,
    }));

  const handleExportReport = (format: ExportFormat) => {
    const baseFilename = `reporte-${heroMetric}-${period}-fiber-connect`;
    if (format === "xlsx") {
      downloadXlsx({
        filename: `${baseFilename}.xlsx`,
        title: `Reporte · ${METRIC_CSV_COLUMNS[heroMetric]}`,
        subtitle: `Período: ${period} · ${splinePoints.length} puntos`,
        sheetName: "Reporte",
        columns: reportColumns,
        rows: buildReportRows(),
        includeSummarySheet: true,
        metadata: [
          { label: "Métrica principal", value: METRIC_CSV_COLUMNS[heroMetric] },
          { label: "Período", value: period },
          { label: "Órdenes del período", value: stats.totalOrders },
        ],
      });
    } else {
      downloadStructuredCsv({
        filename: `${baseFilename}.csv`,
        columns: reportColumns,
        rows: buildReportRows(),
      });
    }
  };

  const handleServerExport = async (
    kind: ServerExportKind,
    format: ExportFormat,
  ) => {
    setDownloadingKind(kind);
    setDownloadError(null);
    try {
      await downloadServerExport(kind, format);
    } catch (err) {
      setDownloadError(
        getErrorMessage(
          err,
          `No se pudo descargar el archivo ${format === "xlsx" ? "Excel" : "CSV"}`,
        ),
      );
    } finally {
      setDownloadingKind(null);
    }
  };

  const ordersLabel = stats.totalOrders === 1 ? "orden" : "órdenes";

  return (
    <div ref={containerRef} className="space-y-3 min-w-0">
      {downloadError && (
        <div
          role="alert"
          className="rounded-[18px] bg-(--t-bad-soft) px-4 py-3 text-[12.5px] text-(--t-bad) flex flex-wrap items-center justify-between gap-2"
        >
          <span>{downloadError}</span>
          <button
            type="button"
            onClick={() => setDownloadError(null)}
            className="t-btn-ghost h-8 px-3 text-[12px]"
          >
            Cerrar
          </button>
        </div>
      )}

      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Reportes"
            className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)"
          />
          <p className="mt-1.5 text-[13.5px] sm:text-[14px] text-(--t-muted) tabular-nums">
            {formatCurrency(stats.totalRevenue)} en ingresos ·{" "}
            {stats.totalOrders} {ordersLabel} · {stats.paymentRate.toFixed(1)}%
            cobrado
          </p>
        </div>

        <div className="fc-phead-actions">
          <DashboardSegmented
            value={period}
            onChange={setPeriod}
            ariaLabel="Período del reporte"
            options={[
              { id: "7d", label: "7 días" },
              { id: "30d", label: "30 días" },
              { id: "quarter", label: "Trimestre" },
              { id: "year", label: "Año" },
            ]}
          />
          <ExportActionMenu
            label="Exportar reporte"
            disabled={splinePoints.length === 0}
            onExportXlsx={() => handleExportReport("xlsx")}
            onExportCsv={() => handleExportReport("csv")}
          />
          <ExportActionMenu
            label="Órdenes"
            disabled={downloadingKind !== null}
            loading={downloadingKind === "orders"}
            onExportXlsx={() => void handleServerExport("orders", "xlsx")}
            onExportCsv={() => void handleServerExport("orders", "csv")}
          />
          <ExportActionMenu
            label="Clientes"
            disabled={downloadingKind !== null}
            loading={downloadingKind === "customers"}
            onExportXlsx={() => void handleServerExport("customers", "xlsx")}
            onExportCsv={() => void handleServerExport("customers", "csv")}
          />
          {user?.role === "SUPER_ADMIN" && (
            <ExportActionMenu
              label="Auditoría"
              disabled={downloadingKind !== null}
              loading={downloadingKind === "audit"}
              onExportXlsx={() => void handleServerExport("audit", "xlsx")}
              onExportCsv={() => void handleServerExport("audit", "csv")}
            />
          )}
        </div>
      </header>

      <DashboardTabs
        activeId={activeTab}
        onChange={setActiveTab}
        ariaLabel="Secciones de reportes"
        tabs={[
          { id: "summary", label: "Resumen" },
          { id: "analytics", label: "Tráfico web" },
          { id: "performance", label: "Rendimiento" },
        ]}
      />

      {activeTab === "summary" && (
        <div className="space-y-3 min-w-0">
          <ReportsHeroSection
            heroMetric={heroMetric}
            onSelectMetric={setHeroMetric}
            period={period}
            periodSummary={periodSummary}
            splinePoints={splinePoints}
          />
          <ReportsFunnelHeatmap
            orders={periodOrders}
            totalOrders={stats.totalOrders}
            paymentRate={stats.paymentRate}
            period={period}
          />
          <ReportsBreakdownCards summary={summary} />
        </div>
      )}

      {activeTab === "analytics" && analyticsSlot}

      {activeTab === "performance" && <ReportsPerformanceTab stats={stats} />}
    </div>
  );
}

export function ReportsView(props: ReportsViewProps) {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ReportsViewInner {...props} />
    </Suspense>
  );
}
