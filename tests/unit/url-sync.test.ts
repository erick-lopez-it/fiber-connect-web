import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSyncedUrl } from "../../shared/hooks/use-url-query-sync";

test("buildSyncedUrl omite valores por defecto y vacíos y conserva parámetros ajenos", () => {
  const url = buildSyncedUrl(
    "/dashboard/orders",
    "filter=pending&extra=1",
    {
      view: "",
      status: "ALL",
      q: "  fiber  ",
    },
    {
      view: "",
      status: "ALL",
      q: "",
    },
  );

  assert.equal(url, "/dashboard/orders?filter=pending&extra=1&q=fiber");
});

test("buildSyncedUrl elimina claves limpiadas y devuelve pathname sin '?' final", () => {
  const url = buildSyncedUrl(
    "/dashboard/products",
    "tab=table&q=router&filter=LOW_STOCK",
    {
      tab: "catalogue",
      q: "",
      filter: "ALL",
    },
    {
      tab: "catalogue",
      q: "",
      filter: "ALL",
    },
  );

  assert.equal(url, "/dashboard/products");
});

test("buildSyncedUrl sobrescribe claves existentes manteniendo el orden consistente", () => {
  const url = buildSyncedUrl(
    "/dashboard/reports",
    "tab=summary&range=30d",
    {
      tab: "analytics",
      range: "90d",
    },
    {
      tab: "summary",
      range: "30d",
    },
  );

  assert.equal(url, "/dashboard/reports?tab=analytics&range=90d");
});
