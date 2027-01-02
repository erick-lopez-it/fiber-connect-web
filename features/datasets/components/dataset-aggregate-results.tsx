"use client";

import { useMemo, useState } from "react";
import { FiBarChart2 } from "react-icons/fi";
import DashboardBarChart from "@/shared/ui/charts/dashboard-bar-chart";
import DashboardSplineChart from "@/shared/ui/charts/dashboard-spline-chart";
import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { downloadStructuredCsv } from "@/shared/utils/csv-export";
import type { ExportFormat } from "@/shared/utils/server-export";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";
import {
  DATASET_METRIC_OP_LABELS,
  type Dataset,
  type DatasetColumn,
  type DatasetMetricOp,
  type NormalizedAggregateResult,
} from "../datasets.types";
import { formatMetricValue } from "../datasets.utils";

interface DatasetAggregateResultsProps {
  dataset: Dataset;
  op: DatasetMetricOp;
  groupBy: string;
  activeMetricColumn?: DatasetColumn;
  result: NormalizedAggregateResult;
}

export function DatasetAggregateResults({
  dataset,
  op,
  groupBy,
  activeMetricColumn,
  result,
}: DatasetAggregateResultsProps) {
  const [viewMode, setViewMode] = useState<"table" | "bar" | "line">("table");
  const isCurrency = op !== "count" && activeMetricColumn?.type === "currency";

  const barItems = useMemo(
    () =>
      result.rows.slice(0, 4).map((row, idx) => ({
        key: `${row.label}-${idx}`,
        label: row.label,
        value: row.value,
        count: row.count,
      })),
    [result.rows],
  );

  const splinePoints = useMemo(
    () =>
      result.rows.map((row, idx) => ({
        key: `${row.label}-${idx}`,
        label: row.label.slice(0, 10),
        fullLabel: row.label,
        current: row.value,
        previous: 0,
        count: row.count,
      })),
    [result.rows],
  );

  const handleExport = (format: ExportFormat) => {
    const opLabel = DATASET_METRIC_OP_LABELS[op];
    const groupColumn = dataset.columns.find((c) => c.key === groupBy);
    const valueLabel = activeMetricColumn
      ? `${opLabel} · ${activeMetricColumn.label}`
      : opLabel;

    const columns: ExportColumn[] = [
      {
        key: "label",
        label: groupColumn?.label ?? "Grupo",
        type: "text",
        width: 28,
      },
      {
        key: "value",
        label: valueLabel,
        type: isCurrency ? "currency" : "number",
        sumTotal: op === "count" || op === "sum",
        width: 18,
      },
      {
        key: "count",
        label: "Registros",
        type: "integer",
        sumTotal: true,
        width: 14,
      },
    ];

    const rows =
      result.rows.length > 0
        ? result.rows.map((row) => ({
            label: row.label,
            value: row.value,
            count: row.count,
          }))
        : [
            {
              label: "Total",
              value: result.headline ?? 0,
              count: result.headline ?? 0,
            },
          ];

    const baseName = `${dataset.slug || dataset.id}-agregacion-${op}`;

    if (format === "xlsx") {
      downloadXlsx({
        filename: `${baseName}.xlsx`,
        title: `${dataset.name} · ${opLabel}`,
        subtitle: activeMetricColumn
          ? `Métrica: ${activeMetricColumn.label}`
          : "Resultado agregado del dataset",
        sheetName: "Agregación",
        columns,
        rows,
        includeSummarySheet: true,
        metadata: [
          { label: "Dataset", value: dataset.name },
          { label: "Operación", value: opLabel },
          ...(groupColumn
            ? [{ label: "Agrupado por", value: groupColumn.label }]
            : []),
          { label: "Grupos", value: rows.length },
        ],
      });
    } else {
      downloadStructuredCsv({
        filename: `${baseName}.csv`,
        columns,
        rows,
      });
    }
  };

  return (
    <div className="t-card rounded-[22px] p-4 md:p-5 space-y-4 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="t-tick t-tick-ink" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-(--t-muted) truncate">
              {DATASET_METRIC_OP_LABELS[op]}
              {activeMetricColumn ? ` · ${activeMetricColumn.label}` : ""}
            </p>
            {result.headline !== null && (
              <p className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-(--t-text) tabular-nums">
                {formatMetricValue(result.headline, op, activeMetricColumn)}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {result.rows.length > 0 && (
            <DashboardSegmented
              value={viewMode}
              onChange={setViewMode}
              ariaLabel="Vista de resultados"
              options={[
                { id: "table", label: "Tabla" },
                { id: "bar", label: "Barras" },
                { id: "line", label: "Línea" },
              ]}
            />
          )}
          <ExportActionMenu
            size="sm"
            onExportXlsx={() => handleExport("xlsx")}
            onExportCsv={() => handleExport("csv")}
          />
        </div>
      </div>

      {result.rows.length === 0 ? (
        <div className="flex items-center gap-2 text-[12.5px] text-(--t-muted)">
          <FiBarChart2 className="size-4" />
          <span>Resultado escalar sin desglose por grupo.</span>
        </div>
      ) : viewMode === "bar" ? (
        <div className="space-y-1">
          <DashboardBarChart
            items={barItems}
            modeKey={`${dataset.id}-${op}-${groupBy}`}
            valueType={isCurrency ? "currency" : "count"}
          />
          {result.rows.length > 4 && (
            <p className="text-[11.5px] text-(--t-muted) text-right tabular-nums">
              Mostrando los primeros 4 grupos de {result.rows.length}
            </p>
          )}
        </div>
      ) : viewMode === "line" ? (
        <DashboardSplineChart
          points={splinePoints}
          modeKey={`${dataset.id}-${op}-${groupBy}-line`}
          valueType={isCurrency ? "currency" : "count"}
          height={210}
          title={`Agregación de ${dataset.name}`}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="t-table">
            <thead>
              <tr>
                <th>Grupo</th>
                <th className="text-right">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={`${row.label}-${row.value}`}>
                  <td>{row.label}</td>
                  <td className="text-right font-semibold tabular-nums">
                    {formatMetricValue(row.value, op, activeMetricColumn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
