import { formatCurrency } from "@/shared/utils/formatters";
import type {
  Dataset,
  DatasetAggregateRow,
  DatasetColumn,
  DatasetMetricOp,
  DatasetRecord,
  NormalizedAggregateResult,
} from "./datasets.types";

export function slugifyDatasetName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function normalizeColumnKey(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

export function getDatasetRecordsCount(dataset: Dataset): number {
  if (typeof dataset.recordsCount === "number") return dataset.recordsCount;
  if (typeof dataset._count?.records === "number")
    return dataset._count.records;
  return 0;
}

export function extractRecordData(
  record: DatasetRecord,
): Record<string, unknown> {
  if (record.data && typeof record.data === "object") {
    return record.data;
  }
  return {};
}

export function formatDatasetCellValue(
  value: unknown,
  col: DatasetColumn,
): string {
  if (value === null || value === undefined || value === "") return "—";

  if (col.type === "boolean") {
    if (typeof value === "boolean") return value ? "Sí" : "No";
    const s = String(value).toLowerCase();
    return s === "true" || s === "1" || s === "si" || s === "sí" ? "Sí" : "No";
  }

  if (col.type === "currency") {
    const num = Number(value);
    return Number.isFinite(num) ? formatCurrency(num) : String(value);
  }

  if (col.type === "number") {
    const num = Number(value);
    return Number.isFinite(num)
      ? num.toLocaleString("es-AR", { maximumFractionDigits: 4 })
      : String(value);
  }

  if (col.type === "date") {
    const parsed = new Date(String(value));
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("es-AR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
    }
  }

  return String(value);
}

export function formatMetricValue(
  value: number,
  op: DatasetMetricOp,
  col?: DatasetColumn,
): string {
  if (!Number.isFinite(value)) return "0";
  if (op !== "count" && col?.type === "currency") {
    return formatCurrency(value);
  }
  return value.toLocaleString("es-AR", {
    maximumFractionDigits: op === "avg" ? 2 : 4,
  });
}

export function parseDatasetFieldValue(
  raw: string | boolean,
  col: DatasetColumn,
): unknown {
  if (col.type === "boolean") {
    return Boolean(raw);
  }
  const str = String(raw).trim();
  if (!str) return undefined;

  if (col.type === "number" || col.type === "currency") {
    const num = Number(str.replace(",", "."));
    return Number.isFinite(num) ? num : str;
  }
  return str;
}

export function toInputFieldValue(
  value: unknown,
  col: DatasetColumn,
): string | boolean {
  if (col.type === "boolean") {
    if (typeof value === "boolean") return value;
    const s = String(value ?? "").toLowerCase();
    return s === "true" || s === "1" || s === "si" || s === "sí";
  }
  if (value === null || value === undefined) return "";
  if (col.type === "date") {
    const str = String(value);
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return String(value);
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function extractRowsFromArray(arr: unknown[]): DatasetAggregateRow[] {
  return arr
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object",
    )
    .map((item, idx) => {
      const labelRaw =
        item.label ?? item.group ?? item.key ?? item.bucket ?? item.date ?? idx;
      const valueRaw = item.value ?? item.result ?? item.total ?? item.count;
      const countRaw = item.count ?? item.value ?? 0;
      return {
        label:
          labelRaw === null || labelRaw === undefined || labelRaw === ""
            ? "Sin valor"
            : String(labelRaw),
        value: toFiniteNumber(valueRaw, 0),
        count: toFiniteNumber(countRaw, 0),
      };
    });
}

export function normalizeAggregateResult(
  raw: unknown,
): NormalizedAggregateResult {
  if (typeof raw === "number") {
    return { headline: raw, rows: [] };
  }
  if (Array.isArray(raw)) {
    const rows = extractRowsFromArray(raw);
    const total = rows.reduce((sum, r) => sum + r.value, 0);
    return { headline: rows.length > 0 ? total : 0, rows };
  }
  if (!raw || typeof raw !== "object") {
    return { headline: null, rows: [] };
  }

  const obj = raw as Record<string, unknown>;
  const listCandidate =
    obj.groups ?? obj.buckets ?? obj.rows ?? obj.series ?? obj.items;
  const rows = Array.isArray(listCandidate)
    ? extractRowsFromArray(listCandidate)
    : [];

  const directVal = obj.value ?? obj.result ?? obj.total ?? obj.count;
  const headline =
    directVal !== undefined && directVal !== null
      ? toFiniteNumber(directVal, 0)
      : rows.length > 0
        ? rows.reduce((sum, r) => sum + r.value, 0)
        : null;

  return { headline, rows };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
