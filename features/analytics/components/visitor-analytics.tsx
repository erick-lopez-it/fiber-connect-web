"use client";

import {
  FiActivity,
  FiGlobe,
  FiMonitor,
  FiSmartphone,
  FiTablet,
  FiUsers,
} from "react-icons/fi";
import type { PieLabelRenderProps } from "recharts";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAnalytics } from "@/features/analytics/hooks/use-analytics";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardSectionSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import { StatCard } from "@/shared/ui/stat-card";
import type { AnalyticsPeriod } from "../analytics.types";

const PERIOD_LABELS: Record<AnalyticsPeriod, string> = {
  "7d": "7 días",
  "30d": "30 días",
  "90d": "90 días",
  "1y": "1 año",
};

const DEVICE_COLORS: Record<string, string> = {
  Desktop: "var(--t-cobalt)",
  Móvil: "var(--t-citron-t)",
  Tablet: "var(--t-teal)",
};

const CHART_PALETTE = [
  "var(--t-cobalt)",
  "var(--t-teal)",
  "var(--t-sky)",
  "var(--t-amber)",
  "var(--t-slate)",
  "var(--t-citron-t)",
];

const DEVICE_ICONS: Record<string, typeof FiMonitor> = {
  Desktop: FiMonitor,
  Móvil: FiSmartphone,
  Tablet: FiTablet,
};

function formatDateLabel(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

const TOOLTIP_STYLE = {
  backgroundColor: "#141414",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "10px",
  fontSize: "12.5px",
  color: "#f3f3f3",
};

export function VisitorAnalytics() {
  const { stats, period, setPeriod, isLoading, error, isNetworkError, retry } =
    useAnalytics();

  if (isLoading) {
    return <DashboardSectionSkeleton />;
  }

  if (error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar las analíticas"
        description={
          isNetworkError
            ? "Verificá que el servidor esté activo e intentá de nuevo"
            : error
        }
        isNetworkError={isNetworkError}
        onRetry={retry}
      />
    );
  }

  const deviceData = stats.deviceDistribution.map((d) => ({
    name: d.device,
    value: d.count,
    percentage: d.percentage,
  }));

  const browserData = stats.browserDistribution.map((b) => ({
    name: b.browser,
    visitas: b.count,
    percentage: b.percentage,
  }));

  const countryData = stats.countryDistribution.map((c) => ({
    name: c.country,
    visitas: c.count,
    percentage: c.percentage,
  }));

  const lineData = stats.viewsPerDay.map((d) => ({
    date: formatDateLabel(d.date),
    visitas: d.count,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[18px] font-semibold text-(--t-text) flex items-center gap-2">
            <FiActivity className="text-(--t-primary) size-4" />
            Tráfico del sitio
          </h2>
          <p className="text-[12.5px] text-(--t-muted) mt-0.5">
            Visitas y dispositivos de acceso
          </p>
        </div>

        <DashboardSegmented
          value={period}
          onChange={setPeriod}
          ariaLabel="Período de analíticas"
          options={(Object.keys(PERIOD_LABELS) as AnalyticsPeriod[]).map(
            (p) => ({
              id: p,
              label: PERIOD_LABELS[p],
            }),
          )}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Visitas totales"
          value={stats.totalViews.toLocaleString("es-AR")}
          icon={FiUsers}
          tone="cobalt"
        >
          <p className="text-[12px] mt-2 text-(--t-on-tile-dim)">
            Últimos {PERIOD_LABELS[period]}
          </p>
        </StatCard>

        <StatCard
          title="Visitas hoy"
          value={stats.todayViews.toLocaleString("es-AR")}
          icon={FiGlobe}
          tone="citron"
        />

        <StatCard
          title="Dispositivos"
          value={stats.deviceDistribution.length}
          icon={FiMonitor}
          tone="neutral"
        >
          <div className="pt-2 space-y-1">
            {stats.deviceDistribution.map((d) => {
              const Icon = DEVICE_ICONS[d.device] || FiMonitor;
              return (
                <div
                  key={d.device}
                  className="flex items-center justify-between text-[12px]"
                >
                  <span className="text-(--t-muted) flex items-center gap-1.5">
                    <Icon className="size-3" />
                    {d.device}
                  </span>
                  <span className="text-(--t-text) font-semibold">
                    {d.percentage}%
                  </span>
                </div>
              );
            })}
          </div>
        </StatCard>
      </div>

      <div className="t-card p-5">
        <h3 className="text-[15px] font-semibold text-(--t-text) mb-4">
          Visitas por día
        </h3>
        <div className="h-70">
          {lineData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--t-line-2)"
                  opacity={0.7}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "var(--t-muted)" }}
                  tickLine={false}
                  axisLine={false}
                  interval={Math.max(0, Math.floor(lineData.length / 8))}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--t-muted)" }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="visitas"
                  stroke="var(--t-cobalt)"
                  strokeWidth={2.2}
                  dot={lineData.length <= 31}
                  activeDot={{ r: 5, fill: "var(--t-primary)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-(--t-muted)">
              Sin datos para este período
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="t-card p-5">
          <h3 className="text-[15px] font-semibold text-(--t-text) mb-4">
            Dispositivos
          </h3>
          {deviceData.length > 0 ? (
            <div className="h-65">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deviceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="name"
                    label={(props: PieLabelRenderProps) =>
                      `${props.name} ${props.percent ? (props.percent * 100).toFixed(1) : 0}%`
                    }
                    labelLine={false}
                  >
                    {deviceData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={DEVICE_COLORS[entry.name] || "var(--t-slate)"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value).toLocaleString("es-AR")} visitas`,
                      "",
                    ]}
                    contentStyle={TOOLTIP_STYLE}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-65 text-(--t-muted)">
              Sin datos
            </div>
          )}
        </div>

        <div className="t-card p-5">
          <h3 className="text-[15px] font-semibold text-(--t-text) mb-4">
            Navegadores
          </h3>
          {browserData.length > 0 ? (
            <div className="h-65">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={browserData} layout="vertical">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--t-line-2)"
                    opacity={0.7}
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "var(--t-muted)" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "var(--t-muted)" }}
                    tickLine={false}
                    axisLine={false}
                    width={80}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value).toLocaleString("es-AR")} visitas`,
                      "",
                    ]}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar dataKey="visitas" radius={[0, 6, 6, 0]}>
                    {browserData.map((entry, i) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_PALETTE[i % CHART_PALETTE.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-65 text-(--t-muted)">
              Sin datos
            </div>
          )}
        </div>

        <div className="t-card p-5">
          <h3 className="text-[15px] font-semibold text-(--t-text) mb-4">
            Países
          </h3>
          {countryData.length > 0 ? (
            <div className="h-65">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={countryData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--t-line-2)"
                    opacity={0.7}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "var(--t-muted)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--t-muted)" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value).toLocaleString("es-AR")} visitas`,
                      "",
                    ]}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Legend />
                  <Bar dataKey="visitas" radius={[6, 6, 0, 0]}>
                    {countryData.map((entry, i) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_PALETTE[i % CHART_PALETTE.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-65 text-(--t-muted)">
              Sin datos
            </div>
          )}
        </div>

        <div className="t-card p-5">
          <h3 className="text-[15px] font-semibold text-(--t-text) mb-4">
            Páginas más visitadas
          </h3>
          {stats.topPages.length > 0 ? (
            <div className="space-y-2.5">
              {stats.topPages.map((page, i) => {
                const maxCount = stats.topPages[0].count;
                const barWidth =
                  maxCount > 0 ? (page.count / maxCount) * 100 : 0;
                const pageName =
                  page.path === "/" ? "Inicio" : page.path.replace(/^\//g, "");
                return (
                  <div
                    key={page.path}
                    className="flex items-center gap-3 p-1.5 rounded-[10px] transition-colors hover:bg-(--t-card-2)"
                  >
                    <span
                      className={`rounded-[7px] text-[12px] font-bold flex items-center justify-center shrink-0 size-6.5 ${
                        i === 0
                          ? "bg-(--t-primary) text-(--t-on-primary)"
                          : "bg-(--t-card-2) text-(--t-text)"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-(--t-text) truncate">
                        /{pageName}
                      </p>
                      <div className="h-1.5 bg-(--t-well) rounded-full overflow-hidden mt-1.5">
                        <div
                          className="h-full rounded-full bg-(--t-cobalt) transition-all duration-500"
                          style={{ width: `${Math.max(6, barWidth)}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-[13px] font-semibold text-(--t-text) shrink-0">
                      {page.count.toLocaleString("es-AR")}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-50 text-(--t-muted)">
              Sin datos
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
