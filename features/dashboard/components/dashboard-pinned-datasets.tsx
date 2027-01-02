"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FiArrowRight, FiDatabase } from "react-icons/fi";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { API_CONFIG } from "@/shared/config/api.config";
import DashboardBarChart from "@/shared/ui/charts/dashboard-bar-chart";
import DashboardSplineChart from "@/shared/ui/charts/dashboard-spline-chart";
import { apiGet } from "@/shared/utils/api-client";
import { formatCurrency } from "@/shared/utils/formatters";

interface PinnedDatasetRow {
  label: string;
  value: number;
  count: number;
}

interface PinnedDatasetWidget {
  id: string;
  slug: string;
  name: string;
  description?: string;
  chartType: "kpi" | "bar" | "line" | "table";
  metricOp: "count" | "sum" | "avg" | "min" | "max";
  metricColumn?: string;
  isCurrency: boolean;
  headline: number | null;
  rows: PinnedDatasetRow[];
}

const OP_LABELS: Record<PinnedDatasetWidget["metricOp"], string> = {
  count: "Conteo",
  sum: "Suma",
  avg: "Promedio",
  min: "Mínimo",
  max: "Máximo",
};

const toNum = (v: unknown, fallback = 0): number =>
  Number.isFinite(Number(v)) ? Number(v) : fallback;

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

function parseRows(list: unknown): PinnedDatasetRow[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (i): i is Record<string, unknown> => Boolean(i) && typeof i === "object",
    )
    .map((item, idx) => {
      const lbl =
        item.label ?? item.group ?? item.key ?? item.bucket ?? item.date ?? idx;
      const val = item.value ?? item.result ?? item.total ?? item.count;
      return {
        label:
          lbl === null || lbl === undefined || lbl === ""
            ? "Sin valor"
            : String(lbl),
        value: toNum(val),
        count: toNum(item.count ?? val),
      };
    });
}

function normalizePinnedWidgets(raw: unknown): PinnedDatasetWidget[] {
  const root = asRecord(raw);
  const list = Array.isArray(raw)
    ? raw
    : (root.items ?? root.datasets ?? root.widgets);
  if (!Array.isArray(list)) return [];

  const widgets: PinnedDatasetWidget[] = [];
  for (const entry of list) {
    const obj = asRecord(entry);
    const ds = obj.dataset ? asRecord(obj.dataset) : obj;
    const cfg = asRecord(ds.dashboardConfig ?? obj.dashboardConfig);
    const agg = asRecord(obj.result ?? obj.aggregate ?? obj.data ?? obj);
    const id = String(ds.id ?? obj.id ?? "");
    const slug = String(ds.slug ?? obj.slug ?? id);
    if (!id && !slug) continue;

    const rawChart = String(cfg.chartType ?? "kpi");
    const chartType: PinnedDatasetWidget["chartType"] =
      rawChart === "bar" || rawChart === "line" || rawChart === "table"
        ? rawChart
        : "kpi";
    const rawOp = String(cfg.metricOp ?? "count");
    const metricOp: PinnedDatasetWidget["metricOp"] =
      rawOp === "sum" || rawOp === "avg" || rawOp === "min" || rawOp === "max"
        ? rawOp
        : "count";
    const metricColumn =
      typeof cfg.metricColumn === "string" ? cfg.metricColumn : undefined;
    const cols = Array.isArray(ds.columns)
      ? (ds.columns as Array<{ key?: string; type?: string }>)
      : [];
    const isCurrency =
      metricOp !== "count" &&
      cols.find((c) => c.key === metricColumn)?.type === "currency";
    const rows = parseRows(
      agg.groups ?? agg.buckets ?? agg.rows ?? agg.series ?? obj.rows,
    );
    const directVal = agg.value ?? agg.result ?? agg.total ?? agg.count;
    const headline =
      directVal !== undefined && directVal !== null
        ? toNum(directVal)
        : rows.length > 0
          ? rows.reduce((sum, r) => sum + r.value, 0)
          : null;

    widgets.push({
      id: id || slug,
      slug,
      name: String(ds.name ?? obj.name ?? "Dataset"),
      description:
        typeof ds.description === "string" ? ds.description : undefined,
      chartType,
      metricOp,
      metricColumn,
      isCurrency,
      headline,
      rows,
    });
  }
  return widgets;
}

function formatWidgetValue(w: PinnedDatasetWidget, val: number): string {
  if (w.isCurrency) return formatCurrency(val);
  return val.toLocaleString("es-AR", {
    maximumFractionDigits: w.metricOp === "avg" ? 2 : 4,
  });
}

export function DashboardPinnedDatasets() {
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const canViewDatasets = canAccess(user?.role, "datasets");
  const [widgets, setWidgets] = useState<PinnedDatasetWidget[]>([]);

  useEffect(() => {
    if (!canViewDatasets) {
      setWidgets([]);
      return;
    }
    let active = true;
    apiGet<unknown>(API_CONFIG.ENDPOINTS.DASHBOARD_DATASETS)
      .then((res) => {
        if (active) setWidgets(normalizePinnedWidgets(res));
      })
      .catch(() => {
        if (active) setWidgets([]);
      });
    return () => {
      active = false;
    };
  }, [canViewDatasets]);

  if (!canViewDatasets || widgets.length === 0) return null;

  return (
    <section className="space-y-3" aria-label="Datasets fijados">
      <div className="t-chead justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiDatabase className="size-4" />
          </span>
          <h2 className="text-[15px] font-semibold text-(--t-text) truncate">
            Datasets fijados
          </h2>
        </div>
        <Link
          href="/dashboard/datasets"
          className="t-link inline-flex items-center gap-1 shrink-0"
        >
          Ver todos <FiArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {widgets.map((widget) => (
          <div
            key={widget.id}
            data-card
            className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-3 min-w-0"
          >
            <div className="t-chead justify-between gap-2.5 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="t-disc">
                  <FiDatabase className="size-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                    {widget.name}
                  </h3>
                  <p className="text-[12px] text-(--t-muted) truncate">
                    {OP_LABELS[widget.metricOp]}
                    {widget.metricColumn ? ` · ${widget.metricColumn}` : ""}
                  </p>
                </div>
              </div>
              <Link
                href={`/dashboard/datasets?dataset=${encodeURIComponent(widget.slug)}`}
                className="t-link inline-flex items-center gap-1 shrink-0"
              >
                Abrir <FiArrowRight className="size-3.5" />
              </Link>
            </div>

            {widget.chartType === "kpi" || widget.rows.length === 0 ? (
              <div className="py-2.5 min-w-0">
                <p className="text-[26px] sm:text-[30px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
                  {widget.headline !== null
                    ? formatWidgetValue(widget, widget.headline)
                    : "—"}
                </p>
                {widget.description && (
                  <p className="text-[12px] text-(--t-muted) mt-2 line-clamp-2">
                    {widget.description}
                  </p>
                )}
              </div>
            ) : widget.chartType === "bar" ? (
              <DashboardBarChart
                items={widget.rows.slice(0, 4).map((r, idx) => ({
                  key: `${r.label}-${idx}`,
                  label: r.label,
                  value: r.value,
                  count: r.count,
                }))}
                modeKey={`pinned-${widget.id}`}
                valueType={widget.isCurrency ? "currency" : "count"}
              />
            ) : widget.chartType === "line" ? (
              <DashboardSplineChart
                points={widget.rows.map((r, idx) => ({
                  key: `${r.label}-${idx}`,
                  label: r.label.slice(0, 10),
                  fullLabel: r.label,
                  current: r.value,
                  previous: 0,
                  count: r.count,
                }))}
                modeKey={`pinned-line-${widget.id}`}
                valueType={widget.isCurrency ? "currency" : "count"}
                height={188}
                title={widget.name}
              />
            ) : (
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="t-table">
                  <thead>
                    <tr>
                      <th>Grupo</th>
                      <th className="text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {widget.rows.slice(0, 6).map((row) => (
                      <tr key={`${row.label}-${row.value}`}>
                        <td className="truncate max-w-40 sm:max-w-52">
                          {row.label}
                        </td>
                        <td className="text-right font-semibold tabular-nums whitespace-nowrap">
                          {formatWidgetValue(widget, row.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
