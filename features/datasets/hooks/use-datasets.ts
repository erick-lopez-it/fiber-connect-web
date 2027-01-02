"use client";

import { useCallback, useEffect, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  apiDelete,
  apiDownload,
  apiGet,
  apiPatch,
  apiPost,
} from "@/shared/utils/api-client";
import { downloadStructuredCsv, parseCsvRows } from "@/shared/utils/csv-export";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { ExportFormat } from "@/shared/utils/server-export";
import {
  downloadXlsx,
  type ExportColumn,
  type ExportColumnType,
} from "@/shared/utils/xlsx-export";
import type {
  Dataset,
  DatasetAggregateRequest,
  DatasetColumnType,
  DatasetInput,
  DatasetUpdateInput,
  NormalizedAggregateResult,
} from "../datasets.types";
import { normalizeAggregateResult } from "../datasets.utils";

interface UseDatasetsOptions {
  autoFetch?: boolean;
}

function normalizeDatasetsList(payload: unknown): Dataset[] {
  if (Array.isArray(payload)) return payload as Dataset[];
  if (payload && typeof payload === "object") {
    const record = payload as { items?: unknown; datasets?: unknown };
    if (Array.isArray(record.items)) return record.items as Dataset[];
    if (Array.isArray(record.datasets)) return record.datasets as Dataset[];
  }
  return [];
}

function mapDatasetColumnTypeToExport(
  colType: DatasetColumnType,
): ExportColumnType {
  switch (colType) {
    case "currency":
      return "currency";
    case "number":
      return "number";
    case "date":
      return "date";
    case "boolean":
      return "boolean";
    default:
      return "text";
  }
}

function buildDatasetExportColumns(
  dataset: Dataset,
  csvHeaders: readonly string[],
): ExportColumn[] {
  const usedHeaders = new Set<string>();
  const columns: ExportColumn[] = [];

  for (const col of dataset.columns) {
    const matchedHeader =
      csvHeaders.find((h) => h === col.key) ??
      csvHeaders.find((h) => h === col.label) ??
      csvHeaders.find(
        (h) =>
          h.trim().toLowerCase() === col.key.trim().toLowerCase() ||
          h.trim().toLowerCase() === col.label.trim().toLowerCase(),
      );

    const exportKey = matchedHeader ?? col.key;
    usedHeaders.add(exportKey);
    const type = mapDatasetColumnTypeToExport(col.type);
    columns.push({
      key: exportKey,
      label: col.label,
      type,
      sumTotal: type === "currency" || type === "number",
    });
  }

  for (const header of csvHeaders) {
    if (usedHeaders.has(header)) continue;
    usedHeaders.add(header);
    columns.push({
      key: header,
      label: header,
      type: "text",
      sumTotal: false,
    });
  }

  return columns;
}

export function useDatasets(options?: UseDatasetsOptions) {
  const autoFetch = options?.autoFetch ?? true;
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState<boolean>(autoFetch);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiGet<unknown>(API_CONFIG.ENDPOINTS.DATASETS);
      setDatasets(normalizeDatasetsList(response));
    } catch (err) {
      setError(getErrorMessage(err, "No pudimos cargar los datasets"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!autoFetch) {
      setLoading(false);
      return;
    }
    void refetch();
  }, [autoFetch, refetch]);

  const getDataset = useCallback(async (idOrSlug: string) => {
    return apiGet<Dataset>(
      `${API_CONFIG.ENDPOINTS.DATASETS}/${encodeURIComponent(idOrSlug)}`,
    );
  }, []);

  const createDataset = useCallback(
    async (input: DatasetInput) => {
      const created = await apiPost<Dataset>(
        API_CONFIG.ENDPOINTS.DATASETS,
        input,
      );
      await refetch();
      return created;
    },
    [refetch],
  );

  const updateDataset = useCallback(
    async (id: string, input: DatasetUpdateInput) => {
      const updated = await apiPatch<Dataset>(
        `${API_CONFIG.ENDPOINTS.DATASETS}/${encodeURIComponent(id)}`,
        input,
      );
      await refetch();
      return updated;
    },
    [refetch],
  );

  const deleteDataset = useCallback(
    async (id: string, opts?: { hard?: boolean }) => {
      const query = opts?.hard ? "?hard=true" : "";
      await apiDelete(
        `${API_CONFIG.ENDPOINTS.DATASETS}/${encodeURIComponent(id)}${query}`,
      );
      setDatasets((prev) => prev.filter((item) => item.id !== id));
    },
    [],
  );

  const exportDataset = useCallback(
    async (dataset: Dataset, format: ExportFormat = "xlsx") => {
      const blob = await apiDownload(
        API_CONFIG.ENDPOINTS.DATASETS_EXPORT_CSV(dataset.id),
      );
      const csvText = await blob.text();
      const { headers, rows } = parseCsvRows(csvText);
      const columns = buildDatasetExportColumns(dataset, headers);
      const baseFilename = dataset.slug || dataset.id;

      if (format === "xlsx") {
        downloadXlsx({
          filename: `${baseFilename}.xlsx`,
          title: dataset.name,
          subtitle: dataset.description ?? undefined,
          sheetName: dataset.name,
          columns,
          rows,
          includeSummarySheet: true,
          metadata: [
            { label: "Slug", value: dataset.slug },
            { label: "Columnas", value: columns.length },
            { label: "Registros", value: rows.length },
          ],
        });
      } else {
        downloadStructuredCsv({
          filename: `${baseFilename}.csv`,
          columns,
          rows,
        });
      }
    },
    [],
  );

  const exportDatasetCsv = useCallback(
    async (dataset: Dataset) => {
      await exportDataset(dataset, "csv");
    },
    [exportDataset],
  );

  const aggregateDataset = useCallback(
    async (
      id: string,
      body: DatasetAggregateRequest,
    ): Promise<NormalizedAggregateResult> => {
      const raw = await apiPost<unknown>(
        API_CONFIG.ENDPOINTS.DATASETS_AGGREGATE(id),
        body,
      );
      return normalizeAggregateResult(raw);
    },
    [],
  );

  return {
    datasets,
    loading,
    error,
    refetch,
    getDataset,
    createDataset,
    updateDataset,
    deleteDataset,
    exportDataset,
    exportDatasetCsv,
    aggregateDataset,
  };
}
