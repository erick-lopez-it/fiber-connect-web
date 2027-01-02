"use client";

import {
  DATASET_CHART_TYPE_LABELS,
  DATASET_DATE_TRUNC_LABELS,
  DATASET_METRIC_OP_LABELS,
  type DatasetChartType,
  type DatasetDateTrunc,
  type DatasetMetricOp,
} from "../datasets.types";
import type { DraftDatasetColumn } from "./dataset-column-editor";

const CHART_TYPES = Object.keys(
  DATASET_CHART_TYPE_LABELS,
) as DatasetChartType[];
const METRIC_OPS = Object.keys(DATASET_METRIC_OP_LABELS) as DatasetMetricOp[];
const DATE_TRUNCS = Object.keys(
  DATASET_DATE_TRUNC_LABELS,
) as DatasetDateTrunc[];

interface DatasetDashboardConfigFieldsProps {
  validColumns: DraftDatasetColumn[];
  numericColumns: DraftDatasetColumn[];
  externalKeyColumn: string;
  onExternalKeyChange: (val: string) => void;
  pinned: boolean;
  onPinnedChange: (val: boolean) => void;
  chartType: DatasetChartType;
  onChartTypeChange: (val: DatasetChartType) => void;
  metricOp: DatasetMetricOp;
  onMetricOpChange: (val: DatasetMetricOp) => void;
  metricColumn: string;
  onMetricColumnChange: (val: string) => void;
  groupBy: string;
  onGroupByChange: (val: string) => void;
  dateTrunc: DatasetDateTrunc | "";
  onDateTruncChange: (val: DatasetDateTrunc | "") => void;
  metricColumnError?: string;
}

export function DatasetDashboardConfigFields({
  validColumns,
  numericColumns,
  externalKeyColumn,
  onExternalKeyChange,
  pinned,
  onPinnedChange,
  chartType,
  onChartTypeChange,
  metricOp,
  onMetricOpChange,
  metricColumn,
  onMetricColumnChange,
  groupBy,
  onGroupByChange,
  dateTrunc,
  onDateTruncChange,
  metricColumnError,
}: DatasetDashboardConfigFieldsProps) {
  const groupByCol = validColumns.find((c) => c.key === groupBy);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="ds-ext-key" className="t-field-label">
            <span>Columna de clave externa</span>
            <span className="t-field-optional">Opcional</span>
          </label>
          <select
            id="ds-ext-key"
            value={externalKeyColumn}
            onChange={(e) => onExternalKeyChange(e.target.value)}
            className="t-select w-full"
          >
            <option value="">Sin clave externa</option>
            {validColumns.map((col) => (
              <option key={col._id} value={col.key}>
                {col.label || col.key} ({col.key})
              </option>
            ))}
          </select>
        </div>

        <div className="t-toggle-box">
          <div>
            <p className="text-[13px] font-semibold text-(--t-text)">
              Fijar en Dashboard
            </p>
            <p className="text-[11.5px] text-(--t-muted)">
              Mostrar widget en el panel principal
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pinned}
            aria-label="Fijar dataset en Dashboard"
            data-checked={pinned}
            onClick={() => onPinnedChange(!pinned)}
            className="t-switch"
          >
            <span className="t-switch-thumb" />
          </button>
        </div>
      </div>

      {pinned && (
        <div className="rounded-2xl bg-(--t-card-2) p-4 space-y-3 shadow-[inset_0_0_0_1px_var(--t-line)]">
          <p className="text-[12.5px] font-semibold text-(--t-text)">
            Configuración del widget en Dashboard
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ds-chart" className="t-field-label">
                Tipo de visualización
              </label>
              <select
                id="ds-chart"
                value={chartType}
                onChange={(e) =>
                  onChartTypeChange(e.target.value as DatasetChartType)
                }
                className="t-select w-full h-9 text-[13px]"
              >
                {CHART_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {DATASET_CHART_TYPE_LABELS[ct]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ds-op" className="t-field-label">
                Métrica
              </label>
              <select
                id="ds-op"
                value={metricOp}
                onChange={(e) =>
                  onMetricOpChange(e.target.value as DatasetMetricOp)
                }
                className="t-select w-full h-9 text-[13px]"
              >
                {METRIC_OPS.map((op) => (
                  <option key={op} value={op}>
                    {DATASET_METRIC_OP_LABELS[op]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ds-metric-col" className="t-field-label">
                <span>Columna de métrica</span>
                {metricOp === "count" && (
                  <span className="t-field-optional">Opcional</span>
                )}
              </label>
              <select
                id="ds-metric-col"
                value={metricColumn}
                onChange={(e) => onMetricColumnChange(e.target.value)}
                className="t-select w-full h-9 text-[13px]"
              >
                <option value="">Ninguna (todos los registros)</option>
                {(metricOp === "count" ? validColumns : numericColumns).map(
                  (col) => (
                    <option key={col._id} value={col.key}>
                      {col.label || col.key}
                    </option>
                  ),
                )}
              </select>
              {metricColumnError && (
                <span
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {metricColumnError}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="ds-groupby" className="t-field-label">
                <span>Agrupar por</span>
                <span className="t-field-optional">Opcional</span>
              </label>
              <select
                id="ds-groupby"
                value={groupBy}
                onChange={(e) => onGroupByChange(e.target.value)}
                className="t-select w-full h-9 text-[13px]"
              >
                <option value="">Sin agrupación</option>
                {validColumns.map((col) => (
                  <option key={col._id} value={col.key}>
                    {col.label || col.key}
                  </option>
                ))}
              </select>
            </div>

            {groupBy && (
              <div className="sm:col-span-2">
                <label htmlFor="ds-datetrunc" className="t-field-label">
                  <span>Granularidad temporal</span>
                  <span className="t-field-optional">Opcional</span>
                </label>
                {groupByCol?.type === "date" && (
                  <p className="t-field-help -mt-1 mb-1">
                    Recomendado para columnas de fecha.
                  </p>
                )}
                <select
                  id="ds-datetrunc"
                  value={dateTrunc}
                  onChange={(e) =>
                    onDateTruncChange(e.target.value as DatasetDateTrunc | "")
                  }
                  className="t-select w-full h-9 text-[13px]"
                >
                  <option value="">Sin truncado de fecha</option>
                  {DATE_TRUNCS.map((dt) => (
                    <option key={dt} value={dt}>
                      {DATASET_DATE_TRUNC_LABELS[dt]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
