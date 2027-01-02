import type { ExportColumn, SpreadsheetExportOptions } from "./xlsx-export";

const FORMULA_PREFIX_PATTERN = /^[\s\u00A0\uFEFF]*[=+\-@|\t\r\uFEFF]/;
const ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function sanitizeCsvCell(
  value: string | number | boolean | null | undefined,
): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  const safe = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

function sanitizeDelimitedCell(
  value: string | number | boolean | null | undefined,
  delimiter: string,
): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  const safe = FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw;
  const needsQuote =
    safe.includes(delimiter) ||
    safe.includes('"') ||
    safe.includes("\n") ||
    safe.includes("\r");
  if (needsQuote) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

export function buildCsvContent(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): string {
  const headerLine = headers.map(sanitizeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(sanitizeCsvCell).join(","));
  return `\uFEFF${[headerLine, ...bodyLines].join("\r\n")}`;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): void {
  if (typeof window === "undefined") return;
  const csvContent = buildCsvContent(headers, rows);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function detectDelimiter(headerLine: string): "," | ";" {
  let commas = 0;
  let semis = 0;
  let inQuotes = false;
  for (let i = 0; i < headerLine.length; i++) {
    const ch = headerLine[i];
    if (ch === '"') {
      if (inQuotes && headerLine[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes) {
      if (ch === ",") commas++;
      else if (ch === ";") semis++;
    }
  }
  return semis > commas ? ";" : ",";
}

function parseDelimitedLine(text: string, delimiter: string): string[][] {
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i++;
      }
      row.push(field);
      field = "";
      if (row.some((cell) => cell.length > 0)) {
        records.push(row);
      }
      row = [];
    } else {
      field += ch;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.length > 0)) {
    records.push(row);
  }

  return records;
}

export function parseCsvRows(text: string): {
  headers: string[];
  rows: Array<Record<string, string>>;
} {
  const clean = text.replace(/^\uFEFF/, "");
  if (!clean.trim()) {
    return { headers: [], rows: [] };
  }

  const firstNewline = clean.search(/\r?\n/);
  const firstLine = firstNewline === -1 ? clean : clean.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);
  const matrix = parseDelimitedLine(clean, delimiter);

  if (matrix.length === 0) {
    return { headers: [], rows: [] };
  }

  const rawHeaders = matrix[0] ?? [];
  const seen = new Map<string, number>();
  const headers = rawHeaders.map((raw, idx) => {
    const base = raw.trim() || `columna_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });

  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < matrix.length; i++) {
    const cols = matrix[i] ?? [];
    const record = Object.create(null) as Record<string, string>;
    for (let c = 0; c < headers.length; c++) {
      const header = headers[c];
      if (!header) continue;
      record[header] = (cols[c] ?? "").trim();
    }
    rows.push(record);
  }

  return { headers, rows };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateValue(value: unknown, includeTime: boolean): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    const dateOnlyMatch = ISO_DATE_ONLY_PATTERN.exec(trimmed);
    if (dateOnlyMatch) {
      return `${dateOnlyMatch[3]}/${dateOnlyMatch[2]}/${dateOnlyMatch[1]}`;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return trimmed;
    const base = `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
    return includeTime
      ? `${base} ${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`
      : base;
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    const base = `${pad2(value.getDate())}/${pad2(value.getMonth() + 1)}/${value.getFullYear()}`;
    return includeTime
      ? `${base} ${pad2(value.getHours())}:${pad2(value.getMinutes())}`
      : base;
  }
  return String(value);
}

function formatStructuredCellValue(
  value: unknown,
  column: ExportColumn,
): string | number | boolean | null | undefined {
  if (value === null || value === undefined || value === "") return "";
  const type = column.type ?? "text";

  if (type === "boolean") {
    if (typeof value === "boolean") return value ? "Sí" : "No";
    if (typeof value === "number") return value !== 0 ? "Sí" : "No";
    const normalized = String(value).trim().toLowerCase();
    if (["true", "1", "si", "sí", "yes"].includes(normalized)) return "Sí";
    if (["false", "0", "no"].includes(normalized)) return "No";
    return String(value);
  }

  if (type === "date") {
    return formatDateValue(value, false);
  }

  if (type === "datetime") {
    return formatDateValue(value, true);
  }

  if (type === "currency") {
    const num = typeof value === "number" ? value : Number(value);
    return Number.isFinite(num) ? num.toFixed(2) : String(value);
  }

  if (type === "number" || type === "integer" || type === "percent") {
    const num = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(num)) return String(value);
    return type === "integer" ? Math.round(num) : num;
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value instanceof Date) {
    return formatDateValue(value, true);
  }

  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

export function buildStructuredCsv(
  options: Pick<SpreadsheetExportOptions, "columns" | "rows">,
  delimiter: ";" | "," = ";",
): string {
  const headerLine = options.columns
    .map((col) => sanitizeDelimitedCell(col.label, delimiter))
    .join(delimiter);

  const bodyLines = options.rows.map((row) =>
    options.columns
      .map((col) => {
        const formatted = formatStructuredCellValue(row[col.key], col);
        return sanitizeDelimitedCell(formatted, delimiter);
      })
      .join(delimiter),
  );

  return `\uFEFF${[headerLine, ...bodyLines].join("\r\n")}`;
}

export function downloadStructuredCsv(
  options: Pick<SpreadsheetExportOptions, "filename" | "columns" | "rows">,
  delimiter: ";" | "," = ";",
): void {
  if (typeof window === "undefined") return;
  const csvContent = buildStructuredCsv(options, delimiter);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = options.filename.toLowerCase().endsWith(".csv")
    ? options.filename
    : `${options.filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
