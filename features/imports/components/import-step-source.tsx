"use client";

import { useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiArrowRight,
  FiDownload,
  FiFileText,
  FiSliders,
  FiUploadCloud,
} from "react-icons/fi";
import {
  downloadXlsx,
  type ExportColumn,
  type ExportColumnType,
} from "@/shared/utils/xlsx-export";
import {
  type DatasetOption,
  IMPORT_ENTITIES,
  IMPORT_MAX_ROWS,
  type ImportMode,
  type ImportTargetEntity,
  type ImportTargetKind,
} from "../imports.types";
import type { ParsedCsvResult } from "../imports-csv.utils";
import ImportTargetConfig from "./import-target-config";

export interface ImportSourceConfig {
  targetKind: ImportTargetKind;
  targetEntity: ImportTargetEntity;
  datasetMode: "existing" | "new";
  datasetId: string;
  newDatasetName: string;
  newDatasetDescription: string;
  mode: ImportMode;
  dedupKey: string;
}

interface ImportStepSourceProps {
  config: ImportSourceConfig;
  onChangeConfig: (patch: Partial<ImportSourceConfig>) => void;
  fileName: string;
  parsedCsv: ParsedCsvResult | null;
  parseError: string | null;
  datasets: readonly DatasetOption[];
  loadingDatasets: boolean;
  previewing: boolean;
  onSelectFile: (file: File) => void;
  onContinue: () => void;
}

const FIELD_TYPE_MAP: Record<string, ExportColumnType> = {
  price: "currency",
  basePrice: "currency",
  total: "currency",
  stock: "integer",
  durationMinutes: "integer",
  isActive: "boolean",
  date: "date",
  createdAt: "date",
  dueDate: "date",
};

const ENTITY_EXAMPLE_ROWS: Record<
  ImportTargetEntity,
  Record<string, unknown>
> = {
  CUSTOMER: {
    name: "María González",
    phone: "+54 9 11 5555-1234",
    email: "maria@ejemplo.com",
    address: "Av. Corrientes 1234, CABA",
    notes: "Cliente frecuente",
  },
  PRODUCT: {
    name: "Producto ejemplo",
    sku: "SKU-001",
    category: "General",
    description: "Descripción breve del producto",
    price: 15000,
    stock: 25,
    isActive: true,
  },
  SERVICE: {
    name: "Servicio técnico",
    description: "Instalación y configuración estándar",
    category: "Soporte",
    basePrice: 12000,
    durationMinutes: 60,
    isActive: true,
  },
  ORDER: {
    orderNumber: "ORD-1001",
    customerName: "María González",
    customerPhone: "+54 9 11 5555-1234",
    customerEmail: "maria@ejemplo.com",
    status: "PENDING",
    total: 27500,
    notes: "Entrega por la tarde",
  },
  QUOTE: {
    quoteNumber: "PRES-1001",
    title: "Presupuesto inicial",
    customerName: "María González",
    customerPhone: "+54 9 11 5555-1234",
    customerEmail: "maria@ejemplo.com",
    customerAddress: "Av. Corrientes 1234, CABA",
    status: "DRAFT",
    notes: "Válido por 15 días",
  },
};

function downloadTemplateForConfig(
  config: ImportSourceConfig,
  datasets: readonly DatasetOption[],
): void {
  if (config.targetKind === "ENTITY") {
    const entity =
      IMPORT_ENTITIES.find((e) => e.id === config.targetEntity) ??
      IMPORT_ENTITIES[0];
    const columns: ExportColumn[] = entity.coreFields.map((field) => ({
      key: field.key,
      label: field.label,
      type: FIELD_TYPE_MAP[field.key] ?? "text",
    }));
    const exampleRow = ENTITY_EXAMPLE_ROWS[entity.id];
    downloadXlsx({
      filename: `plantilla-${entity.id.toLowerCase()}.xlsx`,
      title: `Plantilla de importación · ${entity.label}`,
      subtitle: "Completá las filas debajo del encabezado y subí este archivo",
      sheetName: entity.label,
      columns,
      rows: [exampleRow],
      includeSummarySheet: false,
    });
    return;
  }

  const selectedDataset =
    config.datasetMode === "existing"
      ? datasets.find((d) => d.id === config.datasetId)
      : undefined;
  const datasetLabel =
    selectedDataset?.name ??
    (config.newDatasetName.trim() || "Dataset dinámico");
  const slug =
    selectedDataset?.slug ??
    datasetLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  downloadXlsx({
    filename: `plantilla-${slug || "dataset"}.xlsx`,
    title: `Plantilla de importación · ${datasetLabel}`,
    subtitle: "Adaptá o agregá las columnas necesarias antes de importar",
    sheetName: "Datos",
    columns: [
      { key: "nombre", label: "nombre", type: "text" },
      { key: "valor", label: "valor", type: "text" },
    ],
    rows: [{ nombre: "Ejemplo 1", valor: "100" }],
    includeSummarySheet: false,
  });
}

export default function ImportStepSource({
  config,
  onChangeConfig,
  fileName,
  parsedCsv,
  parseError,
  datasets,
  loadingDatasets,
  previewing,
  onSelectFile,
  onContinue,
}: ImportStepSourceProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const canContinue =
    Boolean(parsedCsv && parsedCsv.rows.length > 0 && !parseError) &&
    (config.targetKind === "ENTITY" ||
      (config.datasetMode === "existing"
        ? Boolean(config.datasetId)
        : config.newDatasetName.trim().length > 0));

  return (
    <div className="min-w-0 space-y-3">
      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 md:p-6 space-y-4 min-w-0"
      >
        <div className="t-chead justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="t-disc">
              <FiUploadCloud className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-semibold text-(--t-text) leading-tight">
                Archivo de origen
              </h2>
              <p className="text-[12.5px] text-(--t-muted) mt-0.5">
                Formatos Excel (.xlsx) y CSV · máximo {IMPORT_MAX_ROWS} filas
                por lote.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {parsedCsv && (
              <span className="t-pill t-pill-neutral tabular-nums">
                {parsedCsv.rows.length} filas · {parsedCsv.headers.length} col.
              </span>
            )}
            <button
              type="button"
              onClick={() => downloadTemplateForConfig(config, datasets)}
              className="t-btn t-btn-sm"
            >
              <FiDownload className="size-3.5 shrink-0" />
              <span>Descargar plantilla</span>
            </button>
          </div>
        </div>

        <label
          htmlFor="csv-upload-input"
          onDragEnter={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsDragging(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) onSelectFile(file);
          }}
          className={`flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed px-4 sm:px-6 py-8 text-center cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-(--t-text) focus-within:border-(--t-text) ${
            isDragging
              ? "border-(--t-text) bg-(--t-hover)"
              : "border-(--t-line-2) bg-(--t-card-2) hover:bg-(--t-hover)"
          }`}
        >
          <span className="t-disc">
            <FiUploadCloud className="size-4" />
          </span>
          <div className="space-y-0.5 max-w-full min-w-0">
            <p className="text-[14px] font-semibold text-(--t-text) break-all sm:break-normal">
              {fileName ||
                "Arrastra tu archivo Excel o CSV, o haz clic para seleccionarlo"}
            </p>
            <p className="text-[12px] text-(--t-muted) tabular-nums">
              Excel (.xlsx) o CSV · hasta {IMPORT_MAX_ROWS} filas
            </p>
          </div>
          <input
            ref={inputRef}
            id="csv-upload-input"
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onSelectFile(file);
            }}
          />
        </label>

        {parseError && (
          <div
            role="alert"
            className="rounded-[14px] bg-(--t-bad-soft) px-4 py-3 text-[13px] text-(--t-bad) flex items-start gap-2.5 min-w-0"
          >
            <FiAlertTriangle className="size-4 shrink-0 mt-0.5" />
            <span className="min-w-0 wrap-break-word">{parseError}</span>
          </div>
        )}

        {parsedCsv && (
          <div className="rounded-[14px] bg-(--t-card-2) px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] min-w-0">
            <div className="flex items-center gap-2 text-(--t-text) min-w-0">
              <FiFileText className="size-4 shrink-0 text-(--t-muted)" />
              <span className="font-semibold truncate">{fileName}</span>
              <span className="text-(--t-muted) shrink-0">
                {parsedCsv.format === "xlsx" ? (
                  <>
                    · Hoja:{" "}
                    <span className="font-semibold text-(--t-text)">
                      {parsedCsv.sheetName ?? "Hoja 1"}
                    </span>
                  </>
                ) : (
                  <>
                    · Delimitador:{" "}
                    <code className="font-mono font-semibold text-(--t-text)">
                      {parsedCsv.delimiter}
                    </code>
                  </>
                )}
              </span>
            </div>
            {parsedCsv.truncated && (
              <span className="text-(--t-warn) font-semibold tabular-nums">
                El archivo tenía {parsedCsv.totalRowsInFile} filas; se
                importarán las primeras {IMPORT_MAX_ROWS}.
              </span>
            )}
          </div>
        )}
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 md:p-6 space-y-5 min-w-0"
      >
        <div className="t-chead">
          <span className="t-disc">
            <FiSliders className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15.5px] font-semibold text-(--t-text) leading-tight">
              Destino y modo de escritura
            </h2>
            <p className="text-[12.5px] text-(--t-muted) mt-0.5">
              Define si los registros ingresan a una entidad base o a un dataset
              dinámico.
            </p>
          </div>
        </div>

        <ImportTargetConfig
          config={config}
          datasets={datasets}
          loadingDatasets={loadingDatasets}
          onChangeConfig={onChangeConfig}
        />

        <div className="flex flex-wrap justify-end pt-4 border-t border-(--t-line)">
          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue || previewing}
            className="t-btn-primary"
          >
            <span>
              {previewing ? "Analizando archivo…" : "Continuar al mapeo"}
            </span>
            <FiArrowRight className="size-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
