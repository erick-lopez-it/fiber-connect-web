import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidWebhookUrl } from "@/features/webhooks/webhooks.types";
import {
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

describe("export formula sanitization hardening", () => {
  it("neutralizes leading pipe and BOM characters in CSV cells", () => {
    assert.equal(sanitizeCsvCell("|calc"), "'|calc");
    assert.equal(
      sanitizeCsvCell(" |cmd|' /C calc'!A0"),
      "' |cmd|' /C calc'!A0",
    );
    assert.equal(sanitizeCsvCell("\uFEFF=1+1"), "'\uFEFF=1+1");
    assert.equal(sanitizeCsvCell("\uFEFFtexto"), "'\uFEFFtexto");
    assert.equal(sanitizeCsvCell(" \uFEFFtexto"), "' \uFEFFtexto");
    assert.equal(sanitizeCsvCell("texto | normal"), "texto | normal");
  });

  it("neutralizes leading pipe and BOM characters in structured CSV and XLSX", () => {
    const csv = buildStructuredCsv({
      columns: [{ key: "note", label: "Nota", type: "text" }],
      rows: [{ note: "|calc" }, { note: "\uFEFF=SUM(1,2)" }],
    });
    const lines = csv.slice(1).split("\r\n");
    assert.equal(lines[1], "'|calc");
    assert.equal(lines[2], "'\uFEFF=SUM(1,2)");

    const xlsx = buildXlsxBytes({
      filename: "formula-check.xlsx",
      title: "Prueba",
      includeSummarySheet: false,
      columns: [{ key: "note", label: "Nota", type: "text" }],
      rows: [{ note: "|calc" }, { note: "\uFEFFtexto" }],
    });
    const sheetXml = extractZipEntryXml(xlsx, "xl/worksheets/sheet1.xml");
    assert.match(sheetXml, /&apos;\|calc/);
    assert.match(sheetXml, /&apos;\uFEFFtexto/);
  });

  it("constructs null-prototype row objects in parseCsvRows", () => {
    const protoKey = "__proto__";
    const parsed = parseCsvRows("constructor,__proto__\nval1,val2");
    const row = parsed.rows[0];
    assert.ok(row);
    assert.equal(Object.getPrototypeOf(row), null);
    assert.equal(row.constructor, "val1");
    assert.equal(Reflect.get(row, protoKey), "val2");
  });
});

describe("isValidWebhookUrl SSRF hardening", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  function withNodeEnv(env: string | undefined, fn: () => void) {
    const envRef = process.env as Record<string, string | undefined>;
    envRef.NODE_ENV = env;
    try {
      fn();
    } finally {
      if (originalNodeEnv === undefined) {
        delete envRef.NODE_ENV;
      } else {
        envRef.NODE_ENV = originalNodeEnv;
      }
    }
  }

  it("enforces HTTPS and public hosts in production", () => {
    withNodeEnv("production", () => {
      assert.equal(isValidWebhookUrl("https://hooks.example.com/events"), true);
      assert.equal(isValidWebhookUrl("https://172.15.0.1/hook"), true);
      assert.equal(isValidWebhookUrl("https://172.32.0.1/hook"), true);

      // Plaintext HTTP & credentials
      assert.equal(isValidWebhookUrl("http://hooks.example.com/events"), false);
      assert.equal(
        isValidWebhookUrl("https://user:pass@hooks.example.com/events"),
        false,
      );
      assert.equal(
        isValidWebhookUrl("https://token@hooks.example.com/events"),
        false,
      );

      // Loopback, private, link-local, metadata, and internal hosts
      const blocked = [
        "http://localhost:4000/hook",
        "https://localhost/hook",
        "http://127.0.0.1:4000/hook",
        "https://127.0.0.1/hook",
        "https://127.1.2.3/hook",
        "https://service.local/hook",
        "https://metadata.google.internal/hook",
        "https://10.0.0.5/hook",
        "https://192.168.1.10/hook",
        "https://172.16.0.1/hook",
        "https://172.31.255.254/hook",
        "https://169.254.169.254/latest/meta-data/",
        "https://0.0.0.0/hook",
        "https://[::1]/hook",
        "https://[fc00::1]/hook",
        "https://[fd12:3456::1]/hook",
        "https://[fe80::1]/hook",
        "https://[::ffff:127.0.0.1]/hook",
        "https://[::ffff:169.254.169.254]/hook",
      ];
      for (const url of blocked) {
        assert.equal(isValidWebhookUrl(url), false, `Expected blocked: ${url}`);
      }
    });
  });

  it("allows http only for localhost/127.0.0.1 outside production", () => {
    withNodeEnv("development", () => {
      assert.equal(isValidWebhookUrl("http://localhost:4000/hook"), true);
      assert.equal(isValidWebhookUrl("http://127.0.0.1:4000/hook"), true);
      assert.equal(isValidWebhookUrl("https://localhost:4000/hook"), true);
      assert.equal(isValidWebhookUrl("http://hooks.example.com/hook"), false);
      assert.equal(
        isValidWebhookUrl("http://user:pass@localhost:4000/hook"),
        false,
      );
      assert.equal(
        isValidWebhookUrl("https://169.254.169.254/latest/meta-data/"),
        false,
      );
    });
  });
});
