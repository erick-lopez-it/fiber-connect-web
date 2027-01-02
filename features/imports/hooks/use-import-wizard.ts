"use client";

import { useState } from "react";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { ImportSourceConfig } from "../components/import-step-source";
import type {
  ColumnMappingEntry,
  ImportCommitRequest,
  ImportCommitResponse,
  ImportOnError,
  ImportPreviewRequest,
  ImportPreviewResponse,
} from "../imports.types";
import {
  buildDefaultColumnMapping,
  type ParsedCsvResult,
  parseCsvText,
  slugifyImportKey,
} from "../imports-csv.utils";
import { MAX_IMPORT_FILE_BYTES, parseXlsxBuffer } from "../imports-xlsx.utils";

export type WizardStep = 1 | 2 | 3;

const INITIAL_CONFIG: ImportSourceConfig = {
  targetKind: "ENTITY",
  targetEntity: "CUSTOMER",
  datasetMode: "existing",
  datasetId: "",
  newDatasetName: "",
  newDatasetDescription: "",
  mode: "UPSERT",
  dedupKey: "",
};

interface UseImportWizardOptions {
  previewImport: (
    payload: ImportPreviewRequest,
  ) => Promise<ImportPreviewResponse>;
  commitImport: (payload: ImportCommitRequest) => Promise<ImportCommitResponse>;
  showSuccess: (title: string, msg?: string) => void;
  showError: (title: string, msg?: string) => void;
}

export function useImportWizard(opts: UseImportWizardOptions) {
  const [step, setStep] = useState<WizardStep>(1);
  const [config, setConfig] = useState<ImportSourceConfig>(INITIAL_CONFIG);
  const [fileName, setFileName] = useState("");
  const [parsedCsv, setParsedCsv] = useState<ParsedCsvResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreviewResponse | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMappingEntry[]>([]);
  const [onError, setOnError] = useState<ImportOnError>("skip");
  const [autoCreateCustomFields, setAutoCreateCustomFields] = useState(true);
  const [commitResult, setCommitResult] = useState<ImportCommitResponse | null>(
    null,
  );

  const handleSelectFile = async (file: File) => {
    setFileName(file.name);
    setParseError(null);
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setParsedCsv(null);
      setParseError("El archivo supera el tamaño máximo permitido (10 MB).");
      return;
    }
    const isXlsx =
      file.name.toLowerCase().endsWith(".xlsx") ||
      file.type ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    try {
      const parsed = isXlsx
        ? await parseXlsxBuffer(await file.arrayBuffer())
        : parseCsvText(await file.text());

      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setParsedCsv(null);
        setParseError(
          `El archivo ${isXlsx ? "XLSX" : "CSV"} no contiene encabezados o filas válidas.`,
        );
        return;
      }
      setParsedCsv(parsed);
    } catch (err) {
      setParsedCsv(null);
      setParseError(
        getErrorMessage(
          err,
          `No se pudo leer el archivo ${isXlsx ? "XLSX" : "CSV"}. Verificá que no esté dañado.`,
        ),
      );
    }
  };

  const handleRunPreview = async () => {
    if (!parsedCsv) return;
    const payload: ImportPreviewRequest = {
      targetKind: config.targetKind,
      ...(config.targetKind === "ENTITY"
        ? { targetEntity: config.targetEntity }
        : config.datasetMode === "existing" && config.datasetId
          ? { datasetId: config.datasetId }
          : {}),
      mode: config.mode,
      ...(config.dedupKey.trim() ? { dedupKey: config.dedupKey.trim() } : {}),
      ...(fileName ? { fileName } : {}),
      rows: parsedCsv.rows,
    };

    try {
      const response = await opts.previewImport(payload);
      setPreview(response);
      const serverMapping = response.columnMapping ?? response.suggestedMapping;
      setColumnMapping(
        serverMapping && serverMapping.length > 0
          ? serverMapping
          : buildDefaultColumnMapping(
              parsedCsv.headers,
              config.targetKind,
              config.targetEntity,
            ),
      );
      setStep(2);
    } catch (err) {
      opts.showError(
        "Error en el preview",
        getErrorMessage(err, "No se pudo previsualizar la importación"),
      );
    }
  };

  const handleUpdateColumn = (
    index: number,
    patch: Partial<ColumnMappingEntry>,
  ) => {
    setColumnMapping((prev) =>
      prev.map((col, i) => (i === index ? { ...col, ...patch } : col)),
    );
  };

  const handleCommit = async () => {
    if (!parsedCsv) return;
    const payload: ImportCommitRequest = {
      ...(preview?.batchId ? { batchId: preview.batchId } : {}),
      targetKind: config.targetKind,
      ...(config.targetKind === "ENTITY"
        ? { targetEntity: config.targetEntity }
        : config.datasetMode === "existing"
          ? { datasetId: config.datasetId }
          : {
              newDataset: {
                name: config.newDatasetName.trim(),
                slug: slugifyImportKey(config.newDatasetName),
                ...(config.newDatasetDescription.trim()
                  ? { description: config.newDatasetDescription.trim() }
                  : {}),
              },
            }),
      columnMapping,
      mode: config.mode,
      ...(config.dedupKey.trim() ? { dedupKey: config.dedupKey.trim() } : {}),
      onError,
      ...(config.targetKind === "ENTITY" ? { autoCreateCustomFields } : {}),
      ...(fileName ? { fileName } : {}),
      rows: parsedCsv.rows,
    };

    try {
      const result = await opts.commitImport(payload);
      setCommitResult(result);
      setStep(3);
      opts.showSuccess("Importación completada", fileName || undefined);
    } catch (err) {
      opts.showError(
        "Error al importar",
        getErrorMessage(err, "No se pudo confirmar el lote de importación"),
      );
    }
  };

  const resetWizard = () => {
    setStep(1);
    setFileName("");
    setParsedCsv(null);
    setParseError(null);
    setPreview(null);
    setColumnMapping([]);
    setCommitResult(null);
  };

  return {
    step,
    setStep,
    config,
    updateConfig: (patch: Partial<ImportSourceConfig>) =>
      setConfig((prev) => ({ ...prev, ...patch })),
    fileName,
    parsedCsv,
    parseError,
    preview,
    columnMapping,
    onError,
    setOnError,
    autoCreateCustomFields,
    setAutoCreateCustomFields,
    commitResult,
    handleSelectFile,
    handleRunPreview,
    handleUpdateColumn,
    handleCommit,
    resetWizard,
  };
}
