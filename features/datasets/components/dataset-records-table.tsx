"use client";

import {
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiTrash2,
} from "react-icons/fi";
import { StatusPill } from "@/shared/ui/status-pill";
import type { PaginationMeta } from "@/shared/utils/api-client";
import type { Dataset, DatasetRecord } from "../datasets.types";
import { extractRecordData, formatDatasetCellValue } from "../datasets.utils";

interface DatasetRecordsTableProps {
  dataset: Dataset;
  records: DatasetRecord[];
  pagination: PaginationMeta;
  onPageChange: (nextPage: number) => void;
  onEdit: (record: DatasetRecord) => void;
  onDelete: (record: DatasetRecord) => void;
}

function isTruthyBoolean(value: unknown): boolean | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (
    normalized === "true" ||
    normalized === "1" ||
    normalized === "si" ||
    normalized === "sí"
  ) {
    return true;
  }
  if (normalized === "false" || normalized === "0" || normalized === "no") {
    return false;
  }
  return null;
}

export function DatasetRecordsTable({
  dataset,
  records,
  pagination,
  onPageChange,
  onEdit,
  onDelete,
}: DatasetRecordsTableProps) {
  return (
    <div className="t-card overflow-hidden rounded-[22px] min-w-0">
      <div className="overflow-x-auto">
        <table className="t-table">
          <thead>
            <tr>
              {dataset.columns.map((col) => {
                const numeric =
                  col.type === "number" || col.type === "currency";
                return (
                  <th
                    key={col.key}
                    className={numeric ? "text-right" : undefined}
                  >
                    {col.label}
                  </th>
                );
              })}
              <th className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {records.map((rec) => {
              const rowData = extractRecordData(rec);
              return (
                <tr key={rec.id}>
                  {dataset.columns.map((col) => {
                    const rawVal = rowData[col.key];
                    const numeric =
                      col.type === "number" || col.type === "currency";
                    const boolVal =
                      col.type === "boolean" ? isTruthyBoolean(rawVal) : null;

                    return (
                      <td
                        key={col.key}
                        className={`max-w-60 truncate ${
                          numeric ? "text-right tabular-nums" : ""
                        }`}
                      >
                        {col.type === "boolean" && boolVal !== null ? (
                          <StatusPill
                            tone={boolVal ? "good" : "neutral"}
                            size="sm"
                          >
                            {boolVal ? "Sí" : "No"}
                          </StatusPill>
                        ) : (
                          formatDatasetCellValue(rawVal, col)
                        )}
                      </td>
                    );
                  })}
                  <td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(rec)}
                        aria-label="Editar registro"
                        className="t-ibtn size-8"
                      >
                        <FiEdit2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(rec)}
                        aria-label="Eliminar registro"
                        className="t-ibtn size-8 text-(--t-bad)"
                      >
                        <FiTrash2 className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-3.5 border-t border-(--t-line) text-[12.5px] text-(--t-muted)">
        <span className="tabular-nums">
          {records.length.toLocaleString("es-AR")} de{" "}
          {pagination.total.toLocaleString("es-AR")} registros · Página{" "}
          {pagination.page}/{pagination.totalPages}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!pagination.hasPrev && pagination.page <= 1}
            onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
            className="t-btn-sm disabled:opacity-40"
          >
            <FiChevronLeft className="size-3.5" />
            Anterior
          </button>
          <button
            type="button"
            disabled={
              !pagination.hasNext && pagination.page >= pagination.totalPages
            }
            onClick={() => onPageChange(pagination.page + 1)}
            className="t-btn-sm disabled:opacity-40"
          >
            Siguiente
            <FiChevronRight className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
