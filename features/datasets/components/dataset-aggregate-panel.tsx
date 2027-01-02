"use client";

import { useMemo, useState } from "react";
import { FiBarChart2, FiPlay } from "react-icons/fi";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  DATASET_DATE_TRUNC_LABELS,
  DATASET_METRIC_OP_LABELS,
  type Dataset,
  type DatasetAggregateFilter,
  type DatasetAggregateRequest,
  type DatasetDateTrunc,
  type DatasetMetricOp,
  type NormalizedAggregateResult,
} from "../datasets.types";
import {
  DatasetAggregateFilters,
  type DraftAggregateFilter,
} from "./dataset-aggregate-filters";
import { DatasetAggregateResults } from "./dataset-aggregate-results";

interface DatasetAggregatePanelProps {
  dataset: Dataset;
  onAggregate: (
    id: string,
    body: DatasetAggregateRequest,
  ) => Promise<NormalizedAggregateResult>;
}

const METRIC_OPS = Object.keys(DATASET_METRIC_OP_LABELS) as DatasetMetricOp[];
const DATE_TRUNCS = Object.keys(
  DATASET_DATE_TRUNC_LABELS,
) as DatasetDateTrunc[];

let filterSeq = 0;

export function DatasetAggregatePanel({
  dataset,
  onAggregate,
}: DatasetAggregatePanelProps) {
  const [op, setOp] = useState<DatasetMetricOp>(
    dataset.dashboardConfig?.metricOp ?? "count",
  );
  const [column, setColumn] = useState(
    dataset.dashboardConfig?.metricColumn ?? "",
  );
  const [groupBy, setGroupBy] = useState(
    dataset.dashboardConfig?.groupBy ?? "",
  );
  const [dateTrunc, setDateTrunc] = useState<DatasetDateTrunc | "">(
    dataset.dashboardConfig?.dateTrunc ?? "",
  );
  const [filters, setFilters] = useState<DraftAggregateFilter[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NormalizedAggregateResult | null>(null);

  const numericColumns = useMemo(
    () =>
      dataset.columns.filter(
        (c) => c.type === "number" || c.type === "currency",
      ),
    [dataset.columns],
  );
  const activeMetricColumn = useMemo(
    () => dataset.columns.find((c) => c.key === column),
    [dataset.columns, column],
  );

  const handleAddFilter = () => {
    const firstCol = dataset.columns[0]?.key ?? "";
    if (!firstCol) return;
    filterSeq += 1;
    setFilters((prev) => [
      ...prev,
      { _id: `flt-${filterSeq}`, column: firstCol, op: "eq", value: "" },
    ]);
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (op !== "count" && !column) {
      setError("Seleccioná una columna numérica para esta operación");
      return;
    }

    const parsedFilters: DatasetAggregateFilter[] = filters
      .filter((f) => f.column && f.value.trim() !== "")
      .map((f) => {
        const colDef = dataset.columns.find((c) => c.key === f.column);
        let parsedValue: string | number | boolean = f.value.trim();
        if (colDef?.type === "number" || colDef?.type === "currency") {
          const num = Number(parsedValue.replace(",", "."));
          if (Number.isFinite(num)) parsedValue = num;
        } else if (colDef?.type === "boolean") {
          parsedValue = parsedValue.toLowerCase() === "true";
        }
        return { column: f.column, op: f.op, value: parsedValue };
      });

    const body: DatasetAggregateRequest = {
      op,
      ...(column ? { column } : {}),
      ...(groupBy ? { groupBy } : {}),
      ...(groupBy && dateTrunc ? { dateTrunc } : {}),
      ...(parsedFilters.length > 0 ? { filters: parsedFilters } : {}),
    };

    setLoading(true);
    setError(null);
    try {
      const res = await onAggregate(dataset.id, body);
      setResult(res);
    } catch (err) {
      setError(getErrorMessage(err, "No pudimos ejecutar la agregación"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 min-w-0">
      <form
        onSubmit={handleRun}
        className="t-card rounded-[22px] p-4 md:p-5 space-y-4 min-w-0"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiBarChart2 className="size-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Consulta de agregación
              </h3>
              <p className="text-[12px] text-(--t-muted) truncate">
                Calculá métricas y agrupaciones dinámicas sobre los registros
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0">
            <label htmlFor="agg-op" className="t-field-label">
              Operación
            </label>
            <select
              id="agg-op"
              value={op}
              onChange={(e) => setOp(e.target.value as DatasetMetricOp)}
              className="t-select custom-select w-full h-10 text-[13px]"
            >
              {METRIC_OPS.map((key) => (
                <option key={key} value={key}>
                  {DATASET_METRIC_OP_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="agg-col" className="t-field-label">
              <span>Columna</span>
              {op === "count" && (
                <span className="t-field-optional">Opcional</span>
              )}
            </label>
            <select
              id="agg-col"
              value={column}
              onChange={(e) => setColumn(e.target.value)}
              className="t-select custom-select w-full h-10 text-[13px]"
            >
              <option value="">Todos los registros</option>
              {(op === "count" ? dataset.columns : numericColumns).map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="agg-group" className="t-field-label">
              <span>Agrupar por</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <select
              id="agg-group"
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className="t-select custom-select w-full h-10 text-[13px]"
            >
              <option value="">Sin agrupación</option>
              {dataset.columns.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="agg-trunc" className="t-field-label">
              <span>Truncar fecha</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <select
              id="agg-trunc"
              value={dateTrunc}
              disabled={!groupBy}
              onChange={(e) =>
                setDateTrunc(e.target.value as DatasetDateTrunc | "")
              }
              className="t-select custom-select w-full h-10 text-[13px] disabled:opacity-50"
            >
              <option value="">Sin truncar</option>
              {DATE_TRUNCS.map((dt) => (
                <option key={dt} value={dt}>
                  {DATASET_DATE_TRUNC_LABELS[dt]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DatasetAggregateFilters
          columns={dataset.columns}
          filters={filters}
          onAdd={handleAddFilter}
          onChange={setFilters}
        />

        {error && (
          <p role="alert" className="text-[12.5px] text-(--t-bad)">
            {error}
          </p>
        )}

        <div className="flex justify-end border-t border-(--t-line) pt-3">
          <button
            type="submit"
            disabled={loading}
            className="t-btn-primary disabled:opacity-50"
          >
            <FiPlay className="size-3.5" />
            {loading ? "Calculando…" : "Ejecutar consulta"}
          </button>
        </div>
      </form>

      {result && (
        <DatasetAggregateResults
          dataset={dataset}
          op={op}
          groupBy={groupBy}
          activeMetricColumn={activeMetricColumn}
          result={result}
        />
      )}
    </div>
  );
}
