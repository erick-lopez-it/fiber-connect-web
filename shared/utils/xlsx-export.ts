export type ExportColumnType =
  | "text"
  | "number"
  | "integer"
  | "currency"
  | "percent"
  | "date"
  | "datetime"
  | "boolean";

export interface ExportColumn {
  key: string;
  label: string;
  type?: ExportColumnType;
  width?: number;
  sumTotal?: boolean;
}

export interface SpreadsheetExportOptions {
  filename: string;
  title: string;
  subtitle?: string;
  sheetName?: string;
  columns: readonly ExportColumn[];
  rows: ReadonlyArray<Record<string, unknown>>;
  metadata?: ReadonlyArray<{ label: string; value: string | number }>;
  includeSummarySheet?: boolean;
}

const FORMULA_PREFIX_PATTERN = /^[\s\u00A0\uFEFF]*[=+\-@|\t\r\uFEFF]/;
const FORBIDDEN_SHEET_CHARS_PATTERN = /[\\/?*[\]:]/g;
const ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);
const MS_PER_DAY = 86_400_000;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) !== 0 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
    table[i] = crc >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i] ?? 0;
    crc = (crc >>> 8) ^ (CRC32_TABLE[(crc ^ byte) & 0xff] ?? 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function stripInvalidXmlChars(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (
      code >= 0xd800 &&
      code <= 0xdbff &&
      i + 1 < raw.length &&
      raw.charCodeAt(i + 1) >= 0xdc00 &&
      raw.charCodeAt(i + 1) <= 0xdfff
    ) {
      out += raw[i] + (raw[i + 1] ?? "");
      i++;
      continue;
    }
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code <= 0xd7ff) ||
      (code >= 0xe000 && code <= 0xfffd)
    ) {
      out += raw[i];
    }
  }
  return out;
}

function escapeXml(raw: string): string {
  return stripInvalidXmlChars(raw)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function protectFormulaInjection(raw: string): string {
  return FORMULA_PREFIX_PATTERN.test(raw) ? `'${raw}` : raw;
}

function sanitizeSheetName(raw: string | undefined, fallback: string): string {
  const cleaned = (raw ?? fallback)
    .replace(FORBIDDEN_SHEET_CHARS_PATTERN, " ")
    .replace(/\s+/g, " ")
    .trim();
  const safe = cleaned || fallback;
  return safe.length > 31 ? safe.slice(0, 31).trim() : safe;
}

function colIndexToLetter(index: number): string {
  let n = index + 1;
  let letters = "";
  while (n > 0) {
    const remainder = (n - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDisplayTimestamp(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function parseNumericValue(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const normalized = trimmed.replace(/[$\s,]/g, "");
    if (!normalized) return null;
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function parseExcelSerialDate(
  value: unknown,
  includeTime: boolean,
): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const dateOnlyMatch = ISO_DATE_ONLY_PATTERN.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]);
      const day = Number(dateOnlyMatch[3]);
      return (Date.UTC(year, month - 1, day) - EXCEL_EPOCH_MS) / MS_PER_DAY;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    const localUtc = Date.UTC(
      parsed.getFullYear(),
      parsed.getMonth(),
      parsed.getDate(),
      includeTime ? parsed.getHours() : 0,
      includeTime ? parsed.getMinutes() : 0,
      includeTime ? parsed.getSeconds() : 0,
    );
    return (localUtc - EXCEL_EPOCH_MS) / MS_PER_DAY;
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const localUtc = Date.UTC(
      value.getFullYear(),
      value.getMonth(),
      value.getDate(),
      includeTime ? value.getHours() : 0,
      includeTime ? value.getMinutes() : 0,
      includeTime ? value.getSeconds() : 0,
    );
    return (localUtc - EXCEL_EPOCH_MS) / MS_PER_DAY;
  }
  return null;
}

function formatBooleanValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number") return value !== 0 ? "Sí" : "No";
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "si", "sí", "yes"].includes(normalized)) return "Sí";
    if (["false", "0", "no"].includes(normalized)) return "No";
    return value;
  }
  return "";
}

function stringifyCellValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint"
  ) {
    return String(value);
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : formatDisplayTimestamp(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

function inlineStringCell(ref: string, styleIdx: number, raw: string): string {
  const safe = escapeXml(protectFormulaInjection(raw));
  return `<c r="${ref}" s="${styleIdx}" t="inlineStr"><is><t xml:space="preserve">${safe}</t></is></c>`;
}

function numericCell(ref: string, styleIdx: number, value: number): string {
  return `<c r="${ref}" s="${styleIdx}"><v>${value}</v></c>`;
}

function formulaNumericCell(
  ref: string,
  styleIdx: number,
  formula: string,
  cachedValue: number,
): string {
  return `<c r="${ref}" s="${styleIdx}"><f>${escapeXml(formula)}</f><v>${cachedValue}</v></c>`;
}

function emptyStyledCell(ref: string, styleIdx: number): string {
  return `<c r="${ref}" s="${styleIdx}"/>`;
}

function getDataStyleIndex(type: ExportColumnType, isAltRow: boolean): number {
  const offset = isAltRow ? 1 : 0;
  switch (type) {
    case "integer":
      return 6 + offset;
    case "number":
      return 8 + offset;
    case "currency":
      return 10 + offset;
    case "percent":
      return 12 + offset;
    case "date":
      return 14 + offset;
    case "datetime":
      return 16 + offset;
    case "boolean":
      return 18 + offset;
    default:
      return 4 + offset;
  }
}

function getTotalStyleIndex(type: ExportColumnType): number {
  switch (type) {
    case "integer":
      return 21;
    case "number":
      return 22;
    case "currency":
      return 23;
    case "percent":
      return 24;
    default:
      return 20;
  }
}

function isSummableColumn(col: ExportColumn): boolean {
  return col.sumTotal === true || col.type === "currency";
}

function computeColumnWidths(
  columns: readonly ExportColumn[],
  rows: ReadonlyArray<Record<string, unknown>>,
): number[] {
  return columns.map((col) => {
    if (typeof col.width === "number" && Number.isFinite(col.width)) {
      return Math.max(8, Math.min(60, Math.round(col.width)));
    }
    let maxLen = col.label.length;
    const sampleLimit = Math.min(rows.length, 500);
    for (let i = 0; i < sampleLimit; i++) {
      const row = rows[i];
      if (!row) continue;
      const val = row[col.key];
      let displayLen = 0;
      if (col.type === "currency") {
        const n = parseNumericValue(val);
        displayLen = n !== null ? n.toFixed(2).length + 4 : 0;
      } else if (col.type === "date") {
        displayLen = 10;
      } else if (col.type === "datetime") {
        displayLen = 16;
      } else if (col.type === "boolean") {
        displayLen = 4;
      } else {
        displayLen = stringifyCellValue(val).length;
      }
      if (displayLen > maxLen) maxLen = displayLen;
    }
    return Math.max(12, Math.min(44, maxLen + 4));
  });
}

function buildStylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="5">
    <numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/>
    <numFmt numFmtId="165" formatCode="#,##0.##"/>
    <numFmt numFmtId="166" formatCode="0.0&quot;%&quot;"/>
    <numFmt numFmtId="167" formatCode="DD/MM/YYYY"/>
    <numFmt numFmtId="168" formatCode="DD/MM/YYYY HH:mm"/>
  </numFmts>
  <fonts count="7">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><sz val="9.5"/><color rgb="FF475569"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1E293B"/><name val="Calibri"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF334155"/><name val="Calibri"/></font>
  </fonts>
  <fills count="8">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF18233A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E293B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEEF2FF"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/></patternFill></fill>
  </fills>
  <borders count="4">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE2E8F0"/></left>
      <right style="thin"><color rgb="FFE2E8F0"/></right>
      <top style="thin"><color rgb="FFE2E8F0"/></top>
      <bottom style="thin"><color rgb="FFE2E8F0"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left/><right/><top/>
      <bottom style="medium"><color rgb="FF0F172A"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFE2E8F0"/></left>
      <right style="thin"><color rgb="FFE2E8F0"/></right>
      <top style="medium"><color rgb="FF94A3B8"/></top>
      <bottom style="thin"><color rgb="FF94A3B8"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="28">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="3" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="166" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="167" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="167" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="168" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="168" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="3" fontId="4" fillId="6" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="4" fillId="6" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="4" fillId="6" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="166" fontId="4" fillId="6" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="6" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function buildDataSheetXml(
  options: SpreadsheetExportOptions,
  generatedLabel: string,
): string {
  const { columns, rows, title, subtitle } = options;
  const colCount = Math.max(1, columns.length);
  const lastColLetter = colIndexToLetter(colCount - 1);
  const widths = computeColumnWidths(columns, rows);

  const colsXml = widths
    .map(
      (width, idx) =>
        `<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`,
    )
    .join("");

  const effectiveSubtitle =
    subtitle ??
    `Fiber Connect · Generado el ${generatedLabel} · ${rows.length} ${rows.length === 1 ? "registro" : "registros"}`;

  const rowParts: string[] = [];

  const titleCells: string[] = [inlineStringCell("A1", 1, title)];
  for (let c = 1; c < colCount; c++) {
    titleCells.push(emptyStyledCell(`${colIndexToLetter(c)}1`, 1));
  }
  rowParts.push(
    `<row r="1" ht="30" customHeight="1">${titleCells.join("")}</row>`,
  );

  const subtitleCells: string[] = [
    inlineStringCell("A2", 2, effectiveSubtitle),
  ];
  for (let c = 1; c < colCount; c++) {
    subtitleCells.push(emptyStyledCell(`${colIndexToLetter(c)}2`, 2));
  }
  rowParts.push(
    `<row r="2" ht="20" customHeight="1">${subtitleCells.join("")}</row>`,
  );

  rowParts.push('<row r="3" ht="8" customHeight="1"></row>');

  const headerCells = columns.map((col, idx) =>
    inlineStringCell(`${colIndexToLetter(idx)}4`, 3, col.label),
  );
  rowParts.push(
    `<row r="4" ht="26" customHeight="1">${headerCells.join("")}</row>`,
  );

  const columnSums = columns.map(() => 0);
  const columnHasNumeric = columns.map(() => false);

  rows.forEach((row, rIdx) => {
    const excelRow = 5 + rIdx;
    const isAltRow = rIdx % 2 === 1;
    const cellsXml: string[] = [];

    columns.forEach((col, cIdx) => {
      const ref = `${colIndexToLetter(cIdx)}${excelRow}`;
      const colType = col.type ?? "text";
      const styleIdx = getDataStyleIndex(colType, isAltRow);
      const rawValue = row[col.key];

      if (rawValue === null || rawValue === undefined || rawValue === "") {
        cellsXml.push(emptyStyledCell(ref, styleIdx));
        return;
      }

      if (
        colType === "integer" ||
        colType === "number" ||
        colType === "currency" ||
        colType === "percent"
      ) {
        const num = parseNumericValue(rawValue);
        if (num !== null) {
          columnSums[cIdx] = (columnSums[cIdx] ?? 0) + num;
          columnHasNumeric[cIdx] = true;
          cellsXml.push(numericCell(ref, styleIdx, num));
        } else {
          cellsXml.push(
            inlineStringCell(ref, styleIdx, stringifyCellValue(rawValue)),
          );
        }
        return;
      }

      if (colType === "date" || colType === "datetime") {
        const serial = parseExcelSerialDate(rawValue, colType === "datetime");
        if (serial !== null) {
          cellsXml.push(numericCell(ref, styleIdx, serial));
        } else {
          cellsXml.push(
            inlineStringCell(ref, styleIdx, stringifyCellValue(rawValue)),
          );
        }
        return;
      }

      if (colType === "boolean") {
        cellsXml.push(
          inlineStringCell(ref, styleIdx, formatBooleanValue(rawValue)),
        );
        return;
      }

      cellsXml.push(
        inlineStringCell(ref, styleIdx, stringifyCellValue(rawValue)),
      );
    });

    rowParts.push(
      `<row r="${excelRow}" ht="20" customHeight="1">${cellsXml.join("")}</row>`,
    );
  });

  const hasAnySummable = columns.some(isSummableColumn);
  const lastDataRow = 4 + rows.length;
  let totalRows = Math.max(4, lastDataRow);

  if (hasAnySummable && rows.length > 0) {
    const totalsRowNum = lastDataRow + 1;
    totalRows = totalsRowNum;
    const firstNonSummableIdx = columns.findIndex((c) => !isSummableColumn(c));
    const totalCells: string[] = columns.map((col, cIdx) => {
      const colLetter = colIndexToLetter(cIdx);
      const ref = `${colLetter}${totalsRowNum}`;
      const colType = col.type ?? "text";

      if (isSummableColumn(col)) {
        const styleIdx = getTotalStyleIndex(colType);
        const formula = `SUM(${colLetter}5:${colLetter}${lastDataRow})`;
        return formulaNumericCell(
          ref,
          styleIdx,
          formula,
          columnHasNumeric[cIdx] ? (columnSums[cIdx] ?? 0) : 0,
        );
      }

      if (cIdx === firstNonSummableIdx) {
        return inlineStringCell(ref, 20, "Total");
      }

      return emptyStyledCell(ref, 20);
    });

    rowParts.push(
      `<row r="${totalsRowNum}" ht="24" customHeight="1">${totalCells.join("")}</row>`,
    );
  }

  const autoFilterRef = `A4:${lastColLetter}${Math.max(4, lastDataRow)}`;
  const dimensionRef = `A1:${lastColLetter}${totalRows}`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="${dimensionRef}"/>
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowParts.join("")}</sheetData>
  <autoFilter ref="${autoFilterRef}"/>
  <mergeCells count="2">
    <mergeCell ref="A1:${lastColLetter}1"/>
    <mergeCell ref="A2:${lastColLetter}2"/>
  </mergeCells>
</worksheet>`;
}

interface NumericColumnStats {
  label: string;
  type: ExportColumnType;
  total: number;
  average: number;
  min: number;
  max: number;
}

function computeNumericSummaryStats(
  columns: readonly ExportColumn[],
  rows: ReadonlyArray<Record<string, unknown>>,
): NumericColumnStats[] {
  const stats: NumericColumnStats[] = [];

  for (const col of columns) {
    const type = col.type ?? "text";
    if (type !== "number" && type !== "integer" && type !== "currency") {
      continue;
    }
    let count = 0;
    let total = 0;
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;

    for (const row of rows) {
      const num = parseNumericValue(row[col.key]);
      if (num === null) continue;
      count++;
      total += num;
      if (num < min) min = num;
      if (num > max) max = num;
    }

    if (count > 0) {
      stats.push({
        label: col.label,
        type,
        total,
        average: total / count,
        min,
        max,
      });
    }
  }

  return stats;
}

function buildSummarySheetXml(
  options: SpreadsheetExportOptions,
  generatedLabel: string,
): string {
  const stats = computeNumericSummaryStats(options.columns, options.rows);
  const colCount = 5;
  const rowParts: string[] = [];

  rowParts.push(
    `<row r="1" ht="30" customHeight="1">${inlineStringCell("A1", 1, `Resumen · ${options.title}`)}${emptyStyledCell("B1", 1)}${emptyStyledCell("C1", 1)}${emptyStyledCell("D1", 1)}${emptyStyledCell("E1", 1)}</row>`,
  );

  rowParts.push(
    `<row r="2" ht="20" customHeight="1">${inlineStringCell("A2", 2, `Fiber Connect · Generado el ${generatedLabel}`)}${emptyStyledCell("B2", 2)}${emptyStyledCell("C2", 2)}${emptyStyledCell("D2", 2)}${emptyStyledCell("E2", 2)}</row>`,
  );

  rowParts.push('<row r="3" ht="10" customHeight="1"></row>');

  rowParts.push(
    `<row r="4" ht="22" customHeight="1">${inlineStringCell("A4", 25, "Información general")}${emptyStyledCell("B4", 25)}${emptyStyledCell("C4", 25)}${emptyStyledCell("D4", 25)}${emptyStyledCell("E4", 25)}</row>`,
  );

  const overviewRows: Array<{ label: string; value: string | number }> = [
    { label: "Título", value: options.title },
    { label: "Empresa", value: "Fiber Connect" },
    { label: "Fecha de generación", value: generatedLabel },
    { label: "Total de registros", value: options.rows.length },
    { label: "Total de columnas", value: options.columns.length },
    ...(options.metadata ?? []),
  ];

  let currentRow = 5;
  for (const item of overviewRows) {
    const valueCell =
      typeof item.value === "number" && Number.isFinite(item.value)
        ? numericCell(`B${currentRow}`, 6, item.value)
        : inlineStringCell(`B${currentRow}`, 27, String(item.value));
    rowParts.push(
      `<row r="${currentRow}" ht="20" customHeight="1">${inlineStringCell(`A${currentRow}`, 26, item.label)}${valueCell}</row>`,
    );
    currentRow++;
  }

  const mergeCells: string[] = [
    `A1:${colIndexToLetter(colCount - 1)}1`,
    `A2:${colIndexToLetter(colCount - 1)}2`,
    `A4:${colIndexToLetter(colCount - 1)}4`,
  ];

  if (stats.length > 0) {
    currentRow++;
    rowParts.push(
      `<row r="${currentRow}" ht="22" customHeight="1">${inlineStringCell(`A${currentRow}`, 25, "Resumen numérico")}${emptyStyledCell(`B${currentRow}`, 25)}${emptyStyledCell(`C${currentRow}`, 25)}${emptyStyledCell(`D${currentRow}`, 25)}${emptyStyledCell(`E${currentRow}`, 25)}</row>`,
    );
    mergeCells.push(
      `A${currentRow}:${colIndexToLetter(colCount - 1)}${currentRow}`,
    );
    currentRow++;

    rowParts.push(
      `<row r="${currentRow}" ht="24" customHeight="1">${inlineStringCell(`A${currentRow}`, 3, "Columna")}${inlineStringCell(`B${currentRow}`, 3, "Total")}${inlineStringCell(`C${currentRow}`, 3, "Promedio")}${inlineStringCell(`D${currentRow}`, 3, "Mínimo")}${inlineStringCell(`E${currentRow}`, 3, "Máximo")}</row>`,
    );
    currentRow++;

    stats.forEach((stat, idx) => {
      const isAlt = idx % 2 === 1;
      const textStyle = getDataStyleIndex("text", isAlt);
      const numStyle = getDataStyleIndex(stat.type, isAlt);
      rowParts.push(
        `<row r="${currentRow}" ht="20" customHeight="1">${inlineStringCell(`A${currentRow}`, textStyle, stat.label)}${numericCell(`B${currentRow}`, numStyle, stat.total)}${numericCell(`C${currentRow}`, numStyle, stat.average)}${numericCell(`D${currentRow}`, numStyle, stat.min)}${numericCell(`E${currentRow}`, numStyle, stat.max)}</row>`,
      );
      currentRow++;
    });
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:E${Math.max(4, currentRow - 1)}"/>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>
    <col min="1" max="1" width="28" customWidth="1"/>
    <col min="2" max="2" width="20" customWidth="1"/>
    <col min="3" max="3" width="18" customWidth="1"/>
    <col min="4" max="4" width="18" customWidth="1"/>
    <col min="5" max="5" width="18" customWidth="1"/>
  </cols>
  <sheetData>${rowParts.join("")}</sheetData>
  <mergeCells count="${mergeCells.length}">
    ${mergeCells.map((ref) => `<mergeCell ref="${ref}"/>`).join("")}
  </mergeCells>
</worksheet>`;
}

interface ZipFileInput {
  name: string;
  content: string;
}

function buildZipStore(files: readonly ZipFileInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const dosTime = 0x0000;
  const dosDate = 0x5421;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const checksum = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lhView = new DataView(localHeader.buffer);
    lhView.setUint32(0, 0x04034b50, true);
    lhView.setUint16(4, 20, true);
    lhView.setUint16(6, 0x0800, true);
    lhView.setUint16(8, 0, true);
    lhView.setUint16(10, dosTime, true);
    lhView.setUint16(12, dosDate, true);
    lhView.setUint32(14, checksum, true);
    lhView.setUint32(18, dataBytes.length, true);
    lhView.setUint32(22, dataBytes.length, true);
    lhView.setUint16(26, nameBytes.length, true);
    lhView.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cdView = new DataView(centralHeader.buffer);
    cdView.setUint32(0, 0x02014b50, true);
    cdView.setUint16(4, 20, true);
    cdView.setUint16(6, 20, true);
    cdView.setUint16(8, 0x0800, true);
    cdView.setUint16(10, 0, true);
    cdView.setUint16(12, dosTime, true);
    cdView.setUint16(14, dosDate, true);
    cdView.setUint32(16, checksum, true);
    cdView.setUint32(20, dataBytes.length, true);
    cdView.setUint32(24, dataBytes.length, true);
    cdView.setUint16(28, nameBytes.length, true);
    cdView.setUint16(30, 0, true);
    cdView.setUint16(32, 0, true);
    cdView.setUint16(34, 0, true);
    cdView.setUint16(36, 0, true);
    cdView.setUint32(38, 0, true);
    cdView.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, dataBytes);
    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let cdSize = 0;
  for (const part of centralParts) cdSize += part.length;

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, files.length, true);
  eocdView.setUint16(10, files.length, true);
  eocdView.setUint32(12, cdSize, true);
  eocdView.setUint32(16, offset, true);
  eocdView.setUint16(20, 0, true);

  const totalLength = offset + cdSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;

  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);

  return output;
}

export function buildXlsxBytes(options: SpreadsheetExportOptions): Uint8Array {
  const includeSummary = options.includeSummarySheet !== false;
  const dataSheetName = sanitizeSheetName(options.sheetName, "Datos");
  const generatedLabel = formatDisplayTimestamp(new Date());

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${
    includeSummary
      ? '\n  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      : ""
  }
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXml(dataSheetName)}" sheetId="1" r:id="rId1"/>${
      includeSummary
        ? '\n    <sheet name="Resumen" sheetId="2" r:id="rId2"/>'
        : ""
    }
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>${
    includeSummary
      ? '\n  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>\n  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
      : '\n  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
  }
</Relationships>`;

  const files: ZipFileInput[] = [
    { name: "[Content_Types].xml", content: contentTypesXml },
    { name: "_rels/.rels", content: rootRelsXml },
    { name: "xl/workbook.xml", content: workbookXml },
    { name: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
    { name: "xl/styles.xml", content: buildStylesXml() },
    {
      name: "xl/worksheets/sheet1.xml",
      content: buildDataSheetXml(options, generatedLabel),
    },
  ];

  if (includeSummary) {
    files.push({
      name: "xl/worksheets/sheet2.xml",
      content: buildSummarySheetXml(options, generatedLabel),
    });
  }

  return buildZipStore(files);
}

export function downloadXlsx(options: SpreadsheetExportOptions): void {
  if (typeof window === "undefined") return;
  const bytes = buildXlsxBytes(options);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = options.filename.toLowerCase().endsWith(".xlsx")
    ? options.filename
    : `${options.filename}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
