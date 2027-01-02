import {
  type ColumnMappingEntry,
  IMPORT_ENTITIES,
  IMPORT_MAX_ROWS,
  type ImportTargetEntity,
  type ImportTargetKind,
} from "./imports.types";

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, unknown>[];
  delimiter?: "," | ";";
  format?: "csv" | "xlsx";
  sheetName?: string;
  totalRowsInFile: number;
  truncated: boolean;
}

export function stripUtf8Bom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function detectCsvDelimiter(text: string): "," | ";" {
  const clean = stripUtf8Bom(text);
  let inQuotes = false;
  let commaCount = 0;
  let semicolonCount = 0;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '"') {
      if (inQuotes && clean[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes) {
      if (ch === "\n" || ch === "\r") break;
      if (ch === ",") commaCount++;
      else if (ch === ";") semicolonCount++;
    }
  }

  return semicolonCount > commaCount ? ";" : ",";
}

function parseCsvMatrix(text: string, delimiter: "," | ";"): string[][] {
  const clean = stripUtf8Bom(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];

    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function normalizeHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((raw, idx) => {
    const base = raw.trim() || `columna_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

export function parseCsvText(
  text: string,
  maxRows = IMPORT_MAX_ROWS,
): ParsedCsvResult {
  const delimiter = detectCsvDelimiter(text);
  const matrix = parseCsvMatrix(text, delimiter).filter((cols) =>
    cols.some((c) => c.trim() !== ""),
  );

  if (matrix.length === 0) {
    return {
      headers: [],
      rows: [],
      delimiter,
      totalRowsInFile: 0,
      truncated: false,
    };
  }

  const headers = normalizeHeaders(matrix[0] ?? []);
  const dataLines = matrix.slice(1);
  const totalRowsInFile = dataLines.length;
  const truncated = totalRowsInFile > maxRows;
  const sliced = dataLines.slice(0, maxRows);

  const rows: Record<string, unknown>[] = sliced.map((cols) => {
    const record = Object.create(null) as Record<string, string>;
    for (let i = 0; i < headers.length; i++) {
      const header = headers[i];
      if (!header) continue;
      record[header] = (cols[i] ?? "").trim();
    }
    return record;
  });

  return {
    headers,
    rows,
    delimiter,
    totalRowsInFile,
    truncated,
  };
}

export function slugifyImportKey(label: string): string {
  const normalized = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!normalized) return "campo";
  const prefixed = /^[a-z]/.test(normalized) ? normalized : `c_${normalized}`;
  return prefixed.slice(0, 64);
}

export function buildDefaultColumnMapping(
  headers: readonly string[],
  targetKind: ImportTargetKind,
  targetEntity?: ImportTargetEntity,
): ColumnMappingEntry[] {
  const entityMeta = IMPORT_ENTITIES.find((e) => e.id === targetEntity);
  const coreKeys = new Set(
    entityMeta?.coreFields.map((f) => f.key.toLowerCase()) ?? [],
  );
  const coreByLower = new Map(
    entityMeta?.coreFields.map((f) => [f.key.toLowerCase(), f.key]) ?? [],
  );

  return headers.map((sourceColumn) => {
    const slug = slugifyImportKey(sourceColumn);
    if (targetKind === "DATASET") {
      return {
        sourceColumn,
        targetField: slug,
        targetKind: "dataset",
        type: "text",
        label: sourceColumn,
      };
    }

    const compact = slug.replace(/_/g, "");
    const matchedCore =
      coreByLower.get(slug) ??
      coreByLower.get(compact) ??
      (coreKeys.has(sourceColumn.toLowerCase())
        ? coreByLower.get(sourceColumn.toLowerCase())
        : undefined);

    if (matchedCore) {
      return {
        sourceColumn,
        targetField: matchedCore,
        targetKind: "core",
        label: sourceColumn,
      };
    }

    return {
      sourceColumn,
      targetField: slug,
      targetKind: "customField",
      type: "text",
      label: sourceColumn,
    };
  });
}
