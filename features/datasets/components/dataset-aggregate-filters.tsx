"use client";

import { FiPlus, FiTrash2 } from "react-icons/fi";
import {
  DATASET_FILTER_OP_LABELS,
  type DatasetColumn,
  type DatasetFilterOp,
} from "../datasets.types";

export interface DraftAggregateFilter {
  _id: string;
  column: string;
  op: DatasetFilterOp;
  value: string;
}

const FILTER_OPS = Object.keys(DATASET_FILTER_OP_LABELS) as DatasetFilterOp[];

interface DatasetAggregateFiltersProps {
  columns: DatasetColumn[];
  filters: DraftAggregateFilter[];
  onAdd: () => void;
  onChange: (next: DraftAggregateFilter[]) => void;
}

export function DatasetAggregateFilters({
  columns,
  filters,
  onAdd,
  onChange,
}: DatasetAggregateFiltersProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-(--t-muted)">
          Filtros ({filters.length})
        </span>
        <button
          type="button"
          onClick={onAdd}
          disabled={columns.length === 0}
          className="t-btn-sm disabled:opacity-50"
        >
          <FiPlus className="size-3.5" />
          Agregar filtro
        </button>
      </div>

      {filters.map((flt) => (
        <div
          key={flt._id}
          className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center"
        >
          <select
            aria-label="Columna del filtro"
            value={flt.column}
            onChange={(e) =>
              onChange(
                filters.map((f) =>
                  f._id === flt._id ? { ...f, column: e.target.value } : f,
                ),
              )
            }
            className="t-select sm:col-span-4 h-9 text-[12.5px]"
          >
            {columns.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Operador del filtro"
            value={flt.op}
            onChange={(e) =>
              onChange(
                filters.map((f) =>
                  f._id === flt._id
                    ? { ...f, op: e.target.value as DatasetFilterOp }
                    : f,
                ),
              )
            }
            className="t-select sm:col-span-3 h-9 text-[12.5px]"
          >
            {FILTER_OPS.map((fop) => (
              <option key={fop} value={fop}>
                {DATASET_FILTER_OP_LABELS[fop]}
              </option>
            ))}
          </select>

          <input
            type="text"
            aria-label="Valor del filtro"
            placeholder="Valor…"
            value={flt.value}
            onChange={(e) =>
              onChange(
                filters.map((f) =>
                  f._id === flt._id ? { ...f, value: e.target.value } : f,
                ),
              )
            }
            className="t-input sm:col-span-4 h-9 text-[12.5px]"
          />

          <button
            type="button"
            aria-label="Quitar filtro"
            onClick={() => onChange(filters.filter((f) => f._id !== flt._id))}
            className="t-ibtn size-9 text-(--t-bad) justify-self-end"
          >
            <FiTrash2 className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
