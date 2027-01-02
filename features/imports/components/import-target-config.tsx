"use client";

import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import {
  type DatasetOption,
  IMPORT_ENTITIES,
  IMPORT_MODES,
  type ImportTargetEntity,
} from "../imports.types";
import type { ImportSourceConfig } from "./import-step-source";

interface ImportTargetConfigProps {
  config: ImportSourceConfig;
  datasets: readonly DatasetOption[];
  loadingDatasets: boolean;
  onChangeConfig: (patch: Partial<ImportSourceConfig>) => void;
}

export default function ImportTargetConfig({
  config,
  datasets,
  loadingDatasets,
  onChangeConfig,
}: ImportTargetConfigProps) {
  const activeEntity = IMPORT_ENTITIES.find(
    (e) => e.id === config.targetEntity,
  );

  return (
    <div className="min-w-0 space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChangeConfig({ targetKind: "ENTITY" })}
          className={`flex items-start gap-3 min-w-0 rounded-[16px] p-4 text-left border transition-colors cursor-pointer ${
            config.targetKind === "ENTITY"
              ? "border-(--t-text) bg-(--t-card-2)"
              : "border-(--t-line) bg-transparent hover:bg-(--t-card-2)"
          }`}
        >
          <span
            aria-hidden="true"
            className={`t-tick mt-0.5 ${config.targetKind === "ENTITY" ? "" : "t-tick-muted"}`}
          />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-(--t-text)">
              Entidad del sistema
            </p>
            <p className="text-[12px] text-(--t-muted) mt-0.5">
              Clientes, productos, servicios, órdenes o presupuestos (incluye
              campos personalizados).
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeConfig({ targetKind: "DATASET" })}
          className={`flex items-start gap-3 min-w-0 rounded-[16px] p-4 text-left border transition-colors cursor-pointer ${
            config.targetKind === "DATASET"
              ? "border-(--t-text) bg-(--t-card-2)"
              : "border-(--t-line) bg-transparent hover:bg-(--t-card-2)"
          }`}
        >
          <span
            aria-hidden="true"
            className={`t-tick mt-0.5 ${config.targetKind === "DATASET" ? "" : "t-tick-muted"}`}
          />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-(--t-text)">
              Dataset dinámico
            </p>
            <p className="text-[12px] text-(--t-muted) mt-0.5">
              Importa en un dataset existente o crea uno nuevo desde Excel o
              CSV.
            </p>
          </div>
        </button>
      </div>

      {config.targetKind === "ENTITY" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="imp-entity" className="t-field-label">
              Entidad destino
            </label>
            <select
              id="imp-entity"
              value={config.targetEntity}
              onChange={(e) =>
                onChangeConfig({
                  targetEntity: e.target.value as ImportTargetEntity,
                })
              }
              className="t-select custom-select w-full"
            >
              {IMPORT_ENTITIES.map((ent) => (
                <option key={ent.id} value={ent.id}>
                  {ent.label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="imp-dedup" className="t-field-label">
              <span>Clave de deduplicación</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="imp-dedup"
              type="text"
              value={config.dedupKey}
              onChange={(e) => onChangeConfig({ dedupKey: e.target.value })}
              placeholder={activeEntity?.defaultDedupKeys.join(", ") ?? "sku"}
              className="t-input w-full"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center">
            <DashboardSegmented
              ariaLabel="Origen del dataset"
              value={config.datasetMode}
              onChange={(value) => onChangeConfig({ datasetMode: value })}
              options={[
                { id: "existing", label: "Dataset existente" },
                { id: "new", label: "Crear nuevo dataset" },
              ]}
            />
          </div>

          {config.datasetMode === "existing" ? (
            <div className="min-w-0">
              <label htmlFor="imp-dataset-id" className="t-field-label">
                Dataset
              </label>
              <select
                id="imp-dataset-id"
                value={config.datasetId}
                disabled={loadingDatasets}
                onChange={(e) => onChangeConfig({ datasetId: e.target.value })}
                className="t-select custom-select w-full"
              >
                <option value="">
                  {loadingDatasets
                    ? "Cargando datasets…"
                    : datasets.length === 0
                      ? "No hay datasets disponibles"
                      : "Seleccionar dataset…"}
                </option>
                {datasets.map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="imp-new-ds-name" className="t-field-label">
                  Nombre del nuevo dataset
                </label>
                <input
                  id="imp-new-ds-name"
                  type="text"
                  value={config.newDatasetName}
                  onChange={(e) =>
                    onChangeConfig({ newDatasetName: e.target.value })
                  }
                  className="t-input w-full"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="imp-new-ds-desc" className="t-field-label">
                  <span>Descripción</span>
                  <span className="t-field-optional">Opcional</span>
                </label>
                <input
                  id="imp-new-ds-desc"
                  type="text"
                  value={config.newDatasetDescription}
                  onChange={(e) =>
                    onChangeConfig({ newDatasetDescription: e.target.value })
                  }
                  className="t-input w-full"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <span className="t-field-label">Modo de escritura</span>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {IMPORT_MODES.map((m) => {
            const active = config.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeConfig({ mode: m.id })}
                className={`flex items-start gap-2.5 min-w-0 rounded-[14px] p-3.5 text-left border transition-colors cursor-pointer ${
                  active
                    ? "border-(--t-text) bg-(--t-card-2)"
                    : "border-(--t-line) hover:bg-(--t-card-2)"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`t-tick mt-0.5 ${active ? "" : "t-tick-muted"}`}
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-(--t-text)">
                    {m.label}
                  </p>
                  <p className="text-[11.5px] text-(--t-muted) mt-0.5">
                    {m.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
