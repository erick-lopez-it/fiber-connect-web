import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseXlsxBuffer } from "@/features/imports/imports-xlsx.utils";
import {
  buildCsvContent,
  buildStructuredCsv,
  parseCsvRows,
  sanitizeCsvCell,
} from "@/shared/utils/csv-export";
import { buildXlsxBytes } from "@/shared/utils/xlsx-export";

function extractZipEntryXml(bytes: Uint8Array, targetName: string): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8");
  let offset = 0;

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;
    const size = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const name = decoder.decode(
      bytes.subarray(offset + 30, offset + 30 + nameLen),
    );
    const dataStart = offset + 30 + nameLen + extraLen;
    if (name === targetName) {
      return decoder.decode(bytes.subarray(dataStart, dataStart + size));
    }
    offset = dataStart + size;
  }

  throw new Error(`Entry not found in ZIP: ${targetName}`);
}

function hasEocdSignature(bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minOffset = Math.max(0, bytes.length - 22 - 65_535);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) return true;
  }
  return false;
}

describe("xlsx-export", () => {
  it("generates a valid ZIP/OOXML workbook with required entries and metadata", () => {
    const bytes = buildXlsxBytes({
      filename: "pedidos-demo.xlsx",
      title: "Reporte de Pedidos",
      sheetName: "Pedidos/Q1:2026*?",
      columns: [
        { key: "code", label: "Código", type: "text" },
        { key: "notes", label: "Notas", type: "text" },
        { key: "qty", label: "Cantidad", type: "integer", sumTotal: true },
        { key: "amount", label: "Total", type: "currency" },
        { key: "active", label: "Activo", type: "boolean" },
        { key: "createdAt", label: "Fecha", type: "date" },
      ],
      rows: [
        {
          code: "ORD-001",
          notes: "=SUM(1,1)",
          qty: 2,
          amount: 150.5,
          active: true,
          createdAt: "2026-03-15",
        },
        {
          code: "ORD-002",
          notes: "Cliente preferencial",
          qty: 3,
          amount: 249.5,
          active: false,
          createdAt: "2026-03-16",
        },
      ],
      metadata: [{ label: "Sucursal", value: "Matriz" }],
    });

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    assert.equal(view.getUint32(0, true), 0x04034b50);
    assert.equal(hasEocdSignature(bytes), true);

    const workbookXml = extractZipEntryXml(bytes, "xl/workbook.xml");
    assert.match(workbookXml, /name="Pedidos Q1 2026"/);
    assert.match(workbookXml, /name="Resumen"/);

    const sheet1Xml = extractZipEntryXml(bytes, "xl/worksheets/sheet1.xml");
    assert.match(sheet1Xml, /<autoFilter ref="A4:F6"\/>/);
    assert.match(sheet1Xml, /state="frozen"/);
    assert.match(sheet1Xml, /ySplit="4"/);
    assert.match(sheet1Xml, /<f>SUM\(C5:C6\)<\/f>/);
    assert.match(sheet1Xml, /<f>SUM\(D5:D6\)<\/f>/);
    assert.match(sheet1Xml, /&apos;=SUM\(1,1\)/);

    const sheet2Xml = extractZipEntryXml(bytes, "xl/worksheets/sheet2.xml");
    assert.match(sheet2Xml, /Resumen numérico/);
    assert.match(sheet2Xml, /Matriz/);
  });

  it("round-trips cleanly through parseXlsxBuffer", async () => {
    const bytes = buildXlsxBytes({
      filename: "roundtrip.xlsx",
      title: "Prueba Roundtrip",
      sheetName: "Datos",
      includeSummarySheet: false,
      columns: [
        { key: "sku", label: "SKU", type: "text" },
        { key: "name", label: "Producto", type: "text" },
        { key: "price", label: "Precio", type: "currency" },
      ],
      rows: [
        { sku: "FC-01", name: "Router Fiber AX3000", price: 89.99 },
        { sku: "FC-02", name: "ONT GPON", price: 45.0 },
      ],
    });

    const parsed = await parseXlsxBuffer(bytes);
    assert.equal(parsed.format, "xlsx");
    assert.equal(parsed.sheetName, "Datos");
    assert.ok(parsed.rows.length >= 2);
    assert.equal(parsed.headers[0], "Prueba Roundtrip");
    const flatText = JSON.stringify(parsed.rows);
    assert.match(flatText, /FC-01/);
    assert.match(flatText, /Router Fiber AX3000/);
    assert.match(flatText, /FC-02/);
    assert.match(flatText, /ONT GPON/);
  });

  it("omits summary sheet when includeSummarySheet is false", () => {
    const bytes = buildXlsxBytes({
      filename: "single-sheet.xlsx",
      title: "Una Hoja",
      includeSummarySheet: false,
      columns: [{ key: "id", label: "ID" }],
      rows: [{ id: "1" }],
    });

    const workbookXml = extractZipEntryXml(bytes, "xl/workbook.xml");
    assert.doesNotMatch(workbookXml, /name="Resumen"/);
  });
});

describe("csv-export", () => {
  it("keeps existing sanitizeCsvCell and buildCsvContent behavior", () => {
    assert.equal(sanitizeCsvCell("=1+1"), "'=1+1");
    assert.equal(sanitizeCsvCell('a,"b"'), '"a,""b"""');

    const csv = buildCsvContent(["Col A", "Col B"], [["=SUM(A1)", "ok"]]);
    assert.ok(csv.startsWith("\uFEFF"));
    assert.equal(csv, "\uFEFFCol A,Col B\r\n'=SUM(A1),ok");
  });

  it("parses CSV with BOM, quotes, and auto-detected semicolon delimiter", () => {
    const input =
      '\uFEFFNombre;Correo;Nota\r\n"Ana; Gómez";ana@example.com;"Línea 1\nLínea 2"\r\nLuis;luis@example.com;OK';
    const result = parseCsvRows(input);
    assert.deepEqual(result.headers, ["Nombre", "Correo", "Nota"]);
    assert.equal(result.rows.length, 2);
    assert.equal(result.rows[0]?.Nombre, "Ana; Gómez");
    assert.equal(result.rows[0]?.Nota, "Línea 1\nLínea 2");
    assert.equal(result.rows[1]?.Correo, "luis@example.com");
  });

  it("builds structured CSV with BOM, semicolon delimiter, formatting, and formula sanitization", () => {
    const csv = buildStructuredCsv({
      columns: [
        { key: "name", label: "Cliente", type: "text" },
        { key: "active", label: "Activo", type: "boolean" },
        { key: "date", label: "Fecha", type: "date" },
        { key: "total", label: "Total", type: "currency" },
      ],
      rows: [
        {
          name: '=HYPERLINK("http://evil")',
          active: true,
          date: "2026-04-02",
          total: 120.5,
        },
        {
          name: "Carlos",
          active: false,
          date: "2026-04-03",
          total: 10,
        },
      ],
    });

    assert.ok(csv.startsWith("\uFEFF"));
    const lines = csv.slice(1).split("\r\n");
    assert.equal(lines[0], "Cliente;Activo;Fecha;Total");
    assert.equal(
      lines[1],
      `"'=HYPERLINK(""http://evil"")";Sí;02/04/2026;120.50`,
    );
    assert.equal(lines[2], "Carlos;No;03/04/2026;10.00");
  });
});
