import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import { parseCsvText } from "../../features/imports/imports-csv.utils";
import {
  decodeXmlEntities,
  MAX_IMPORT_COLS,
  MAX_IMPORT_FILE_BYTES,
  parseXlsxBuffer,
} from "../../features/imports/imports-xlsx.utils";

function buildZip(entries: Array<{ name: string; content: string }>): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf-8");
    const rawBuf = Buffer.from(entry.content, "utf-8");
    const compBuf = deflateRawSync(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(0, 14);
    localHeader.writeUInt32LE(compBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compBuf);

    const cdHeader = Buffer.alloc(46);
    cdHeader.writeUInt32LE(0x02014b50, 0);
    cdHeader.writeUInt16LE(20, 4);
    cdHeader.writeUInt16LE(20, 6);
    cdHeader.writeUInt16LE(0, 8);
    cdHeader.writeUInt16LE(8, 10);
    cdHeader.writeUInt16LE(0, 12);
    cdHeader.writeUInt16LE(0, 14);
    cdHeader.writeUInt32LE(0, 16);
    cdHeader.writeUInt32LE(compBuf.length, 20);
    cdHeader.writeUInt32LE(rawBuf.length, 24);
    cdHeader.writeUInt16LE(nameBuf.length, 28);
    cdHeader.writeUInt16LE(0, 30);
    cdHeader.writeUInt16LE(0, 32);
    cdHeader.writeUInt16LE(0, 34);
    cdHeader.writeUInt16LE(0, 36);
    cdHeader.writeUInt32LE(0, 38);
    cdHeader.writeUInt32LE(offset, 42);

    cdParts.push(cdHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compBuf.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}

test("parseXlsxBuffer lee shared strings, inline strings, números y celdas salteadas", async () => {
  const xlsx = buildZip([
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Productos" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    {
      name: "xl/sharedStrings.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><sst><si><t>Nombre</t></si><si><t>Precio</t></si><si><t>Nota</t></si><si><t>Router &amp; ONT</t></si></sst>`,
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="s"><v>3</v></c><c r="B2"><v>85000</v></c><c r="C2" t="inlineStr"><is><t>Stock OK</t></is></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>Cable UTP</t></is></c><c r="C3" t="inlineStr"><is><t>Sin precio</t></is></c></row></sheetData></worksheet>`,
    },
  ]);

  const result = await parseXlsxBuffer(new Uint8Array(xlsx));
  assert.equal(result.format, "xlsx");
  assert.equal(result.sheetName, "Productos");
  assert.deepEqual(result.headers, ["Nombre", "Precio", "Nota"]);
  assert.equal(result.totalRowsInFile, 2);
  assert.equal(Object.getPrototypeOf(result.rows[0]), null);
  assert.deepEqual(
    result.rows.map((row) => ({ ...row })),
    [
      { Nombre: "Router & ONT", Precio: "85000", Nota: "Stock OK" },
      { Nombre: "Cable UTP", Precio: "", Nota: "Sin precio" },
    ],
  );
});

test("parseXlsxBuffer rechaza un buffer que no es ZIP/XLSX válido", async () => {
  await assert.rejects(() =>
    parseXlsxBuffer(new Uint8Array(Buffer.from("no-es-un-xlsx"))),
  );
});

test("decodeXmlEntities decodifica en una sola pasada y valida rango de codepoints", () => {
  assert.equal(decodeXmlEntities("&#38;lt;"), "&lt;");
  assert.equal(decodeXmlEntities("&amp;lt;"), "&lt;");
  assert.equal(decodeXmlEntities("&#x110000;"), "&#x110000;");
  assert.equal(decodeXmlEntities("&#9999999999;"), "&#9999999999;");
  assert.equal(
    decodeXmlEntities(
      "A &lt; B &gt; C &quot;D&quot; &apos;E&apos; &#x41; &#66;",
    ),
    `A < B > C "D" 'E' A B`,
  );
});

test("parseXlsxBuffer rechaza archivos mayores a 10 MB", async () => {
  const oversized = new Uint8Array(MAX_IMPORT_FILE_BYTES + 1);
  await assert.rejects(() => parseXlsxBuffer(oversized), /10 MB/);
});

test("parseXlsxBuffer rechaza entradas descomprimidas mayores a 16 MB", async () => {
  const hugeContent = "a".repeat(16 * 1024 * 1024 + 1024);
  const xlsx = buildZip([
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hoja" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>${hugeContent}</t></is></c></row></sheetData></worksheet>`,
    },
  ]);

  await assert.rejects(() => parseXlsxBuffer(new Uint8Array(xlsx)), /16 MB/);
});

test("parseXlsxBuffer rechaza referencias de columna fuera de rango (r=ZZZZZZ1)", async () => {
  const xlsx = buildZip([
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hoja" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Col</t></is></c><c r="ZZZZZZ1" t="inlineStr"><is><t>Boom</t></is></c></row></sheetData></worksheet>`,
    },
  ]);

  await assert.rejects(
    () => parseXlsxBuffer(new Uint8Array(xlsx)),
    new RegExp(String(MAX_IMPORT_COLS)),
  );
});

test("parseXlsxBuffer rechaza entradas ZIP truncadas o fuera de rango", async () => {
  const xlsx = buildZip([
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hoja" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>OK</t></is></c></row></sheetData></worksheet>`,
    },
  ]);

  const corrupted = Buffer.from(xlsx);
  const eocdOffset = corrupted.length - 22;
  const cdOffset = corrupted.readUInt32LE(eocdOffset + 16);
  // Corrupt compressedSize of the first central directory entry beyond buffer bounds
  corrupted.writeUInt32LE(corrupted.length + 500, cdOffset + 20);

  await assert.rejects(
    () => parseXlsxBuffer(new Uint8Array(corrupted)),
    /truncada|fuera de rango/i,
  );
});

test("parseXlsxBuffer detiene el parseo temprano al superar maxRows", async () => {
  const dataRows = Array.from(
    { length: 6 },
    (_, i) =>
      `<row r="${i + 2}"><c r="A${i + 2}" t="inlineStr"><is><t>Item ${i + 1}</t></is></c></row>`,
  ).join("");
  const xlsx = buildZip([
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hoja" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Nombre</t></is></c></row>${dataRows}</sheetData></worksheet>`,
    },
  ]);

  const result = await parseXlsxBuffer(new Uint8Array(xlsx), 2);
  assert.equal(result.truncated, true);
  assert.equal(result.rows.length, 2);
  assert.equal(result.totalRowsInFile, 3);
  assert.deepEqual(
    result.rows.map((row) => ({ ...row })),
    [{ Nombre: "Item 1" }, { Nombre: "Item 2" }],
  );
});

test("parseXlsxBuffer y parseCsvText usan objetos sin prototipo para headers peligrosos", async () => {
  const xlsx = buildZip([
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hoja" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>__proto__</t></is></c><c r="B1" t="inlineStr"><is><t>constructor</t></is></c><c r="C1" t="inlineStr"><is><t>toString</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>polluted</t></is></c><c r="B2" t="inlineStr"><is><t>ctor</t></is></c><c r="C2" t="inlineStr"><is><t>str</t></is></c></row></sheetData></worksheet>`,
    },
  ]);

  const protoKey = "__proto__";
  const xlsxRes = await parseXlsxBuffer(new Uint8Array(xlsx));
  const xlsxRow = xlsxRes.rows[0] as Record<string, string>;
  assert.equal(Object.getPrototypeOf(xlsxRow), null);
  assert.equal(Reflect.get(xlsxRow, protoKey), "polluted");
  assert.equal(xlsxRow.constructor, "ctor");
  assert.equal(xlsxRow.toString, "str");

  const csvRes = parseCsvText(
    "__proto__,constructor,toString\npolluted,ctor,str",
  );
  const csvRow = csvRes.rows[0] as Record<string, string>;
  assert.equal(Object.getPrototypeOf(csvRow), null);
  assert.equal(Reflect.get(csvRow, protoKey), "polluted");
  assert.equal(csvRow.constructor, "ctor");
  assert.equal(csvRow.toString, "str");
});
