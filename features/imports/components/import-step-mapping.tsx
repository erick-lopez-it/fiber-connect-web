"use client";

import { FiArrowLeft, FiCheck, FiColumns, FiSettings } from "react-icons/fi";
import {
  type ColumnMappingEntry,
  type ColumnTargetKind,
  IMPORT_COLUMN_TYPES,
  IMPORT_ENTITIES,
  type ImportColumnType,
  type ImportOnError,
  type ImportPreviewResponse,
  type ImportTargetEntity,
  type ImportTargetKind,
} from "../imports.types";
import ImportPreviewSummary from "./import-preview-summary";

interface ImportStepMappingProps {
  targetKind: ImportTargetKind;
  targetEntity: ImportTargetEntity;
  preview: ImportPreviewResponse | null;
  rows: readonly Record<string, unknown>[];
  columnMapping: readonly ColumnMappingEntry[];
  onError: ImportOnError;
  autoCreateCustomFields: boolean;
  committing: boolean;
  onUpdateColumn: (index: number, patch: Partial<ColumnMappingEntry>) => void;
  onChangeOnError: (mode: ImportOnError) => void;
  onChangeAutoCreate: (enabled: boolean) => void;
  onBack: () => void;
  onCommit: () => void;
}

export default function ImportStepMapping({
  targetKind,
  targetEntity,
  preview,
  rows,
  columnMapping,
  onError,
  autoCreateCustomFields,
  committing,
  onUpdateColumn,
  onChangeOnError,
  onChangeAutoCreate,
  onBack,
  onCommit,
}: ImportStepMappingProps) {
  const entityMeta = IMPORT_ENTITIES.find((e) => e.id === targetEntity);
  const sampleRow = (preview?.sampleRows ?? rows)[0];
  const activeMappings = columnMapping.filter((c) => c.targetKind !== "ignore");
  const ignoredCount = columnMapping.length - activeMappings.length;

  return (
    <div className="min-w-0 space-y-3">
      <ImportPreviewSummary preview={preview} totalRows={rows.length} />

      <div data-card className="t-card rounded-[22px] overflow-hidden min-w-0">
        <div className="t-chead justify-between flex-wrap gap-3 px-4 sm:px-5 py-4 border-b border-(--t-line)">
          <div className="flex items-center gap-3 min-w-0">
            <span className="t-disc">
              <FiColumns className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-(--t-text) leading-tight">
                Asignación de columnas
              </p>
              <p className="text-[12.5px] text-(--t-muted) mt-0.5">
                Define el destino, tipo y obligatoriedad de cada columna.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 tabular-nums">
            <span className="t-pill t-pill-neutral">
              {activeMappings.length}{" "}
              {activeMappings.length === 1 ? "mapeada" : "mapeadas"}
            </span>
            {ignoredCount > 0 && (
              <span className="t-pill t-pill-neutral">
                {ignoredCount} {ignoredCount === 1 ? "ignorada" : "ignoradas"}
              </span>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="t-table w-full min-w-[680px]">
            <thead>
              <tr>
                <th>Columna del archivo</th>
                <th>Ejemplo</th>
                <th>Destino</th>
                <th>Campo</th>
                <th>Tipo</th>
                <th>Obligatorio</th>
              </tr>
            </thead>
            <tbody>
              {columnMapping.map((col, index) => {
                const sampleValue = sampleRow?.[col.sourceColumn];
                const isIgnored = col.targetKind === "ignore";
                return (
                  <tr
                    key={col.sourceColumn}
                    className={isIgnored ? "opacity-55 transition-opacity" : ""}
                  >
                    <td className="font-semibold text-(--t-text)">
                      {col.sourceColumn}
                    </td>
                    <td className="text-[12.5px] text-(--t-muted) max-w-44 truncate">
                      {sampleValue !== undefined && sampleValue !== ""
                        ? String(sampleValue)
                        : "—"}
                    </td>
                    <td>
                      <select
                        aria-label={`Destino para ${col.sourceColumn}`}
                        value={col.targetKind}
                        onChange={(e) => {
                          const nextKind = e.target.value as ColumnTargetKind;
                          onUpdateColumn(index, { targetKind: nextKind });
                        }}
                        className="t-select custom-select h-9 text-[12.5px]"
                      >
                        {targetKind === "ENTITY" ? (
                          <>
                            <option value="core">Campo base</option>
                            <option value="customField">
                              Campo personalizado
                            </option>
                            <option value="ignore">Ignorar</option>
                          </>
                        ) : (
                          <>
                            <option value="dataset">Columna dataset</option>
                            <option value="ignore">Ignorar</option>
                          </>
                        )}
                      </select>
                    </td>
                    <td>
                      {isIgnored ? (
                        <span className="text-[12px] text-(--t-muted)">—</span>
                      ) : col.targetKind === "core" && entityMeta ? (
                        <select
                          aria-label={`Campo base para ${col.sourceColumn}`}
                          value={col.targetField}
                          onChange={(e) =>
                            onUpdateColumn(index, {
                              targetField: e.target.value,
                            })
                          }
                          className="t-select custom-select h-9 text-[12.5px]"
                        >
                          {entityMeta.coreFields.map((f) => (
                            <option key={f.key} value={f.key}>
                              {f.label} ({f.key})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          aria-label={`Clave destino para ${col.sourceColumn}`}
                          value={col.targetField}
                          onChange={(e) =>
                            onUpdateColumn(index, {
                              targetField: e.target.value,
                            })
                          }
                          className="t-input h-9 text-[12.5px] font-mono w-40"
                        />
                      )}
                    </td>
                    <td>
                      {isIgnored || col.targetKind === "core" ? (
                        <span className="text-[12px] text-(--t-muted)">
                          Auto
                        </span>
                      ) : (
                        <select
                          aria-label={`Tipo para ${col.sourceColumn}`}
                          value={col.type ?? "text"}
                          onChange={(e) =>
                            onUpdateColumn(index, {
                              type: e.target.value as ImportColumnType,
                            })
                          }
                          className="t-select custom-select h-9 text-[12.5px]"
                        >
                          {IMPORT_COLUMN_TYPES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td>
                      {isIgnored ? (
                        <span className="text-[12px] text-(--t-muted)">—</span>
                      ) : (
                        <input
                          type="checkbox"
                          aria-label={`Obligatorio ${col.sourceColumn}`}
                          checked={Boolean(col.required)}
                          onChange={(e) =>
                            onUpdateColumn(index, {
                              required: e.target.checked,
                            })
                          }
                          className="size-4 accent-(--t-text) cursor-pointer"
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 space-y-4 min-w-0"
      >
        <div className="t-chead">
          <span className="t-disc">
            <FiSettings className="size-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-(--t-text) leading-tight">
              Opciones de ejecución
            </h3>
            <p className="text-[12.5px] text-(--t-muted) mt-0.5">
              Configura la gestión de errores y creación de campos al confirmar.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="imp-on-error" className="t-field-label">
              Comportamiento ante errores de fila
            </label>
            <select
              id="imp-on-error"
              value={onError}
              onChange={(e) => onChangeOnError(e.target.value as ImportOnError)}
              className="t-select custom-select w-full"
            >
              <option value="skip">
                Omitir filas con error e importar el resto
              </option>
              <option value="abort">
                Abortar todo el lote si alguna fila falla
              </option>
            </select>
          </div>

          {targetKind === "ENTITY" && (
            <div className="t-toggle-box self-end min-w-0">
              <label
                htmlFor="imp-auto-cf"
                className="text-[13px] font-semibold text-(--t-text) cursor-pointer"
              >
                Crear campos personalizados automáticamente
              </label>
              <button
                type="button"
                id="imp-auto-cf"
                role="switch"
                aria-checked={autoCreateCustomFields}
                data-checked={autoCreateCustomFields}
                onClick={() => onChangeAutoCreate(!autoCreateCustomFields)}
                className="t-switch shrink-0"
              >
                <span className="t-switch-thumb" />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-(--t-line)">
          <button
            type="button"
            onClick={onBack}
            disabled={committing}
            className="t-btn"
          >
            <FiArrowLeft className="size-4 shrink-0" />
            <span>Volver</span>
          </button>
          <button
            type="button"
            onClick={onCommit}
            disabled={committing || activeMappings.length === 0}
            className="t-btn-primary tabular-nums"
          >
            <FiCheck className="size-4 shrink-0" />
            <span>
              {committing
                ? "Importando lote…"
                : `Confirmar e importar (${rows.length} filas)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
