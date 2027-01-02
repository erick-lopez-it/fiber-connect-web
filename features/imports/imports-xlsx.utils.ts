import { IMPORT_MAX_ROWS } from "./imports.types";
import type { ParsedCsvResult } from "./imports-csv.utils";

const EOCD_SIGNATURE = 0x06054b50;
const CD_ENTRY_SIGNATURE = 0x02014b50;
const LOCAL_HEADER_SIGNATURE = 0x04034b50;
export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_IMPORT_COLS = 256;
const MAX_DECOMPRESSED_ENTRY_BYTES = 16 * 1024 * 1024;

const NAMED_XML_ENTITIES: Record<string, string> = {
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  amp: "&",
};

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
}

export function decodeXmlEntities(raw: string): string {
  return raw.replace(
    /&(?:#x([0-9a-fA-F]+)|#(\d+)|(lt|gt|quot|apos|amp));/g,
    (
      match,
      hex: string | undefined,
      dec: string | undefined,
      named: string | undefined,
    ) => {
      if (hex !== undefined) {
        const cp = Number.parseInt(hex, 16);
        return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : match;
      }
      if (dec !== undefined) {
        const cp = Number.parseInt(dec, 10);
        return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff
          ? String.fromCodePoint(cp)
          : match;
      }
      if (named !== undefined) {
        return NAMED_XML_ENTITIES[named] ?? match;
      }
      return match;
    },
  );
}

function extractXmlText(fragment: string): string {
  const parts: string[] = [];
  const tRegex = /<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g;
  for (const match of fragment.matchAll(tRegex)) {
    parts.push(decodeXmlEntities(match[1] ?? ""));
  }
  return parts.join("");
}

function parseAttributes(attrString: string): Record<string, string> {
  const attrs = Object.create(null) as Record<string, string>;
  const attrRegex = /([\w:-]+)\s*=\s*"([^"]*)"/g;
  for (const match of attrString.matchAll(attrRegex)) {
    const key = match[1];
    if (key) attrs[key] = decodeXmlEntities(match[2] ?? "");
  }
  return attrs;
}

function readZipEntries(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minEocdSize = 22;
  const maxCommentSize = 65_535;
  const searchStart = Math.max(0, bytes.length - minEocdSize - maxCommentSize);

  let eocdOffset = -1;
  for (let i = bytes.length - minEocdSize; i >= searchStart; i--) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("El archivo no es un XLSX válido (ZIP inválido).");
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");
  const entries = new Map<string, ZipEntry>();

  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (pos + 46 > bytes.length) break;
    if (view.getUint32(pos, true) !== CD_ENTRY_SIGNATURE) {
      throw new Error("Directorio ZIP inválido en archivo XLSX.");
    }
    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const fileNameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    if (pos + 46 + fileNameLen > bytes.length) {
      throw new Error("Directorio ZIP truncado en archivo XLSX.");
    }
    const nameBytes = bytes.subarray(pos + 46, pos + 46 + fileNameLen);
    const name = decoder.decode(nameBytes).replace(/^\/+/, "");
    entries.set(name, { name, method, compressedSize, localHeaderOffset });
    pos += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const writePromise = writer
    .write(copy)
    .then(() => writer.close())
    .catch(() => {});

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_DECOMPRESSED_ENTRY_BYTES) {
        await reader.cancel();
        throw new Error(
          "El archivo XLSX supera el límite de tamaño descomprimido permitido (16 MB por entrada).",
        );
      }
      chunks.push(value);
    }
  } finally {
    await writePromise;
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function readZipEntryText(
  bytes: Uint8Array,
  entry: ZipEntry,
): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offset = entry.localHeaderOffset;
  if (offset < 0 || offset + 30 > bytes.length) {
    throw new Error(`Entrada XLSX truncada: ${entry.name}`);
  }
  if (view.getUint32(offset, true) !== LOCAL_HEADER_SIGNATURE) {
    throw new Error(`Encabezado local inválido: ${entry.name}`);
  }
  const fileNameLen = view.getUint16(offset + 26, true);
  const extraLen = view.getUint16(offset + 28, true);
  const dataStart = offset + 30 + fileNameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;
  if (
    entry.compressedSize < 0 ||
    dataStart < 0 ||
    dataStart > bytes.length ||
    dataEnd < dataStart ||
    dataEnd > bytes.length
  ) {
    throw new Error(`Entrada XLSX truncada o fuera de rango: ${entry.name}`);
  }
  const compressed = bytes.subarray(dataStart, dataEnd);

  let raw: Uint8Array;
  if (entry.method === 0) {
    raw = compressed;
  } else if (entry.method === 8) {
    raw = await inflateRaw(compressed);
  } else {
    throw new Error(`Método de compresión ZIP no soportado: ${entry.method}`);
  }

  return new TextDecoder("utf-8").decode(raw);
}

function parseSharedStrings(xml: string): string[] {
  const strings: string[] = [];
  const siRegex = /<(?:\w+:)?si(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?si>/g;
  for (const match of xml.matchAll(siRegex)) {
    strings.push(extractXmlText(match[1] ?? ""));
  }
  return strings;
}

function resolveFirstSheetInfo(
  workbookXml: string | null,
  relsXml: string | null,
  entries: Map<string, ZipEntry>,
): { path: string; name: string } {
  let sheetName = "Hoja 1";
  let targetRid: string | null = null;

  if (workbookXml) {
    const sheetMatch = /<(?:\w+:)?sheet\s+([^>]*?)\/?\s*>/i.exec(workbookXml);
    if (sheetMatch?.[1]) {
      const attrs = parseAttributes(sheetMatch[1]);
      if (attrs.name) sheetName = attrs.name;
      targetRid = attrs["r:id"] ?? attrs.id ?? null;
    }
  }

  if (targetRid && relsXml) {
    const relRegex = /<Relationship\s+([^>]*?)\/?\s*>/gi;
    for (const match of relsXml.matchAll(relRegex)) {
      const attrs = parseAttributes(match[1] ?? "");
      if (attrs.Id === targetRid && attrs.Target) {
        const normalized = attrs.Target.replace(/^\/+/, "");
        const fullPath = normalized.startsWith("xl/")
          ? normalized
          : `xl/${normalized}`;
        if (entries.has(fullPath)) {
          return { path: fullPath, name: sheetName };
        }
      }
    }
  }

  if (entries.has("xl/worksheets/sheet1.xml")) {
    return { path: "xl/worksheets/sheet1.xml", name: sheetName };
  }

  for (const key of entries.keys()) {
    if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(key)) {
      return { path: key, name: sheetName };
    }
  }

  throw new Error("El archivo XLSX no contiene ninguna hoja de cálculo.");
}

function colRefToIndex(ref: string | undefined, fallbackIdx: number): number {
  if (!ref) {
    if (fallbackIdx < 0 || fallbackIdx >= MAX_IMPORT_COLS) {
      throw new Error(
        `El archivo XLSX supera el límite máximo de columnas permitidas (${MAX_IMPORT_COLS}).`,
      );
    }
    return fallbackIdx;
  }
  const match = /^([A-Za-z]+)/.exec(ref);
  if (!match?.[1]) {
    if (fallbackIdx < 0 || fallbackIdx >= MAX_IMPORT_COLS) {
      throw new Error(
        `El archivo XLSX supera el límite máximo de columnas permitidas (${MAX_IMPORT_COLS}).`,
      );
    }
    return fallbackIdx;
  }
  const letters = match[1].toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
    if (col > MAX_IMPORT_COLS) {
      throw new Error(
        `El archivo XLSX supera el límite máximo de columnas permitidas (${MAX_IMPORT_COLS}).`,
      );
    }
  }
  return col - 1;
}

function parseWorksheetMatrix(
  sheetXml: string,
  sharedStrings: string[],
  maxRows = IMPORT_MAX_ROWS,
): string[][] {
  const matrix: string[][] = [];
  const maxMatrixRows = maxRows + 1;
  const rowRegex = /<(?:\w+:)?row(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?row>/g;
  const cellRegex =
    /<(?:\w+:)?c(?:\s([^>]*?))?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g;

  for (const rowMatch of sheetXml.matchAll(rowRegex)) {
    if (matrix.length > maxMatrixRows) break;
    const rowBody = rowMatch[1] ?? "";
    const rowValues: string[] = [];
    let nextCol = 0;

    for (const cellMatch of rowBody.matchAll(cellRegex)) {
      const attrs = parseAttributes(cellMatch[1] ?? "");
      const body = cellMatch[2] ?? "";
      const colIdx = colRefToIndex(attrs.r, nextCol);
      nextCol = colIdx + 1;

      while (rowValues.length < colIdx) rowValues.push("");

      const cellType = attrs.t ?? "";
      let value = "";
      if (cellType === "inlineStr") {
        value = extractXmlText(body);
      } else {
        const vMatch = /<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/.exec(
          body,
        );
        const rawV = vMatch ? decodeXmlEntities(vMatch[1] ?? "") : "";
        if (cellType === "s") {
          const idx = Number.parseInt(rawV, 10);
          value = Number.isFinite(idx) ? (sharedStrings[idx] ?? "") : "";
        } else if (cellType === "b") {
          value = rawV === "1" ? "true" : "false";
        } else {
          value = rawV;
        }
      }

      rowValues[colIdx] = value.trim();
    }

    if (rowValues.some((v) => v !== "")) {
      matrix.push(rowValues);
      if (matrix.length > maxMatrixRows) break;
    }
  }

  return matrix;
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

export async function parseXlsxBuffer(
  buffer: ArrayBuffer | Uint8Array,
  maxRows = IMPORT_MAX_ROWS,
): Promise<ParsedCsvResult> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength > MAX_IMPORT_FILE_BYTES) {
    throw new Error(
      "El archivo XLSX supera el tamaño máximo permitido (10 MB).",
    );
  }
  const entries = readZipEntries(bytes);

  const sharedStringsEntry = entries.get("xl/sharedStrings.xml");
  const sharedStrings = sharedStringsEntry
    ? parseSharedStrings(await readZipEntryText(bytes, sharedStringsEntry))
    : [];

  const workbookEntry = entries.get("xl/workbook.xml");
  const workbookXml = workbookEntry
    ? await readZipEntryText(bytes, workbookEntry)
    : null;
  const relsEntry = entries.get("xl/_rels/workbook.xml.rels");
  const relsXml = relsEntry ? await readZipEntryText(bytes, relsEntry) : null;

  const sheetInfo = resolveFirstSheetInfo(workbookXml, relsXml, entries);
  const sheetEntry = entries.get(sheetInfo.path);
  if (!sheetEntry) {
    throw new Error("No se encontró la hoja principal del archivo XLSX.");
  }

  const sheetXml = await readZipEntryText(bytes, sheetEntry);
  const matrix = parseWorksheetMatrix(sheetXml, sharedStrings, maxRows);

  if (matrix.length === 0) {
    return {
      headers: [],
      rows: [],
      format: "xlsx",
      sheetName: sheetInfo.name,
      totalRowsInFile: 0,
      truncated: false,
    };
  }

  const firstRow = matrix[0] ?? [];
  const dataLines = matrix.slice(1);
  const totalRowsInFile = dataLines.length;
  const truncated = totalRowsInFile > maxRows;
  const sliced = dataLines.slice(0, maxRows);

  let maxCols = firstRow.length;
  for (const r of sliced) {
    if (r.length > maxCols) maxCols = r.length;
  }
  const paddedHeaders = Array.from({ length: maxCols }, (_, i) =>
    (firstRow[i] ?? "").trim(),
  );
  const headers = normalizeHeaders(paddedHeaders);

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
    format: "xlsx",
    sheetName: sheetInfo.name,
    totalRowsInFile,
    truncated,
  };
}
