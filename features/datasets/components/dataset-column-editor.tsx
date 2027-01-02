"use client";

import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2 } from "react-icons/fi";
import {
  DATASET_COLUMN_TYPE_LABELS,
  type DatasetColumnType,
} from "../datasets.types";
import { normalizeColumnKey } from "../datasets.utils";

export interface DraftDatasetColumn {
  _id: string;
  key: string;
  keyTouched: boolean;
  label: string;
  type: DatasetColumnType;
  required: boolean;
  searchable: boolean;
  optionsText: string;
}

const COLUMN_TYPES = Object.keys(
  DATASET_COLUMN_TYPE_LABELS,
) as DatasetColumnType[];

let draftColSeq = 0;

export function createEmptyDraftColumn(): DraftDatasetColumn {
  draftColSeq += 1;
  return {
    _id: `col-${Date.now()}-${draftColSeq}`,
    key: "",
    keyTouched: false,
    label: "",
    type: "text",
    required: false,
    searchable: false,
    optionsText: "",
  };
}

interface DatasetColumnEditorProps {
  columns: DraftDatasetColumn[];
  onChange: (next: DraftDatasetColumn[]) => void;
  error?: string;
}

export function DatasetColumnEditor({
  columns,
  onChange,
  error,
}: DatasetColumnEditorProps) {
  const updateColumn = (
    id: string,
    patch: Partial<DraftDatasetColumn>,
  ): void => {
    onChange(
      columns.map((col) => (col._id === id ? { ...col, ...patch } : col)),
    );
  };

  const handleLabelChange = (col: DraftDatasetColumn, label: string): void => {
    updateColumn(col._id, {
      label,
      ...(col.keyTouched ? {} : { key: normalizeColumnKey(label) }),
    });
  };

  const handleRemove = (id: string): void => {
    if (columns.length <= 1) return;
    onChange(columns.filter((col) => col._id !== id));
  };

  const handleMove = (index: number, direction: -1 | 1): void => {
    const target = index + direction;
    if (target < 0 || target >= columns.length) return;
    const copy = [...columns];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[13.5px] font-semibold text-(--t-text)">
            Columnas del dataset
          </h3>
          <p className="text-[11.5px] text-(--t-muted)">
            Definí los campos tipados, requeridos y buscables de cada registro
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange([...columns, createEmptyDraftColumn()])}
          className="t-btn-sm shrink-0"
        >
          <FiPlus className="size-3.5" />
          Columna
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-(--t-bad)">
          {error}
        </p>
      )}

      <div className="space-y-2.5">
        {columns.map((col, idx) => (
          <div
            key={col._id}
            className="rounded-2xl bg-(--t-card-2) p-3.5 space-y-2.5 shadow-[inset_0_0_0_1px_var(--t-line)]"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label htmlFor={`${col._id}-label`} className="t-field-label">
                  Etiqueta
                </label>
                <input
                  id={`${col._id}-label`}
                  type="text"
                  value={col.label}
                  onChange={(e) => handleLabelChange(col, e.target.value)}
                  className="t-input w-full h-9 text-[12.5px]"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor={`${col._id}-key`} className="t-field-label">
                  Clave
                </label>
                <input
                  id={`${col._id}-key`}
                  type="text"
                  value={col.key}
                  onChange={(e) =>
                    updateColumn(col._id, {
                      key: normalizeColumnKey(e.target.value),
                      keyTouched: true,
                    })
                  }
                  className="t-input w-full h-9 text-[12.5px] font-mono"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor={`${col._id}-type`} className="t-field-label">
                  Tipo
                </label>
                <select
                  id={`${col._id}-type`}
                  value={col.type}
                  onChange={(e) =>
                    updateColumn(col._id, {
                      type: e.target.value as DatasetColumnType,
                    })
                  }
                  className="t-select w-full h-9 text-[12.5px]"
                >
                  {COLUMN_TYPES.map((typeKey) => (
                    <option key={typeKey} value={typeKey}>
                      {DATASET_COLUMN_TYPE_LABELS[typeKey]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 flex items-end justify-end gap-1">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Subir columna"
                  className="t-ibtn size-8 disabled:opacity-40"
                >
                  <FiArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === columns.length - 1}
                  aria-label="Bajar columna"
                  className="t-ibtn size-8 disabled:opacity-40"
                >
                  <FiArrowDown className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(col._id)}
                  disabled={columns.length <= 1}
                  aria-label="Eliminar columna"
                  className="t-ibtn size-8 text-(--t-bad) disabled:opacity-40"
                >
                  <FiTrash2 className="size-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-0.5">
              <label
                htmlFor={`${col._id}-req`}
                className="inline-flex items-center gap-1.5 text-[12px] text-(--t-text) cursor-pointer select-none"
              >
                <input
                  id={`${col._id}-req`}
                  type="checkbox"
                  checked={col.required}
                  onChange={(e) =>
                    updateColumn(col._id, { required: e.target.checked })
                  }
                  className="size-3.5 accent-(--t-primary)"
                />
                Obligatorio
              </label>

              <label
                htmlFor={`${col._id}-search`}
                className="inline-flex items-center gap-1.5 text-[12px] text-(--t-text) cursor-pointer select-none"
              >
                <input
                  id={`${col._id}-search`}
                  type="checkbox"
                  checked={col.searchable}
                  onChange={(e) =>
                    updateColumn(col._id, { searchable: e.target.checked })
                  }
                  className="size-3.5 accent-(--t-primary)"
                />
                Buscable
              </label>

              {col.type === "enum" && (
                <div className="flex-1 min-w-44">
                  <input
                    id={`${col._id}-opts`}
                    type="text"
                    aria-label="Opciones separadas por coma"
                    placeholder="Opciones separadas por coma"
                    value={col.optionsText}
                    onChange={(e) =>
                      updateColumn(col._id, { optionsText: e.target.value })
                    }
                    className="t-input w-full h-8 text-[12px]"
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
