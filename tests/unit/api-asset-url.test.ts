import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveApiAssetUrl } from "../../shared/config/api.config";

test("resolveApiAssetUrl rechaza entradas vacías, protocol-relative y esquemas peligrosos", () => {
  assert.equal(resolveApiAssetUrl(""), "");
  assert.equal(resolveApiAssetUrl("   "), "");
  assert.equal(resolveApiAssetUrl("//evil.com/image.png"), "");
  assert.equal(resolveApiAssetUrl("\\\\evil.com\\image.png"), "");
  assert.equal(resolveApiAssetUrl("/\\evil.com/image.png"), "");
  assert.equal(resolveApiAssetUrl("javascript:alert(1)"), "");
  assert.equal(resolveApiAssetUrl("data:text/html,<script>"), "");
  assert.equal(resolveApiAssetUrl("vbscript:msgbox(1)"), "");
  assert.equal(resolveApiAssetUrl("file:///etc/passwd"), "");
});

test("resolveApiAssetUrl preserva URLs absolutas http/https válidas", () => {
  assert.equal(
    resolveApiAssetUrl("https://cdn.fiberconnect.com.ar/products/router.webp"),
    "https://cdn.fiberconnect.com.ar/products/router.webp",
  );
  assert.equal(
    resolveApiAssetUrl("  http://localhost:4000/uploads/avatar.png  "),
    "http://localhost:4000/uploads/avatar.png",
  );
});

test("resolveApiAssetUrl resuelve rutas relativas contra API_CONFIG o NEXT_PUBLIC_STORAGE_PUBLIC_URL", () => {
  const previous = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL;
  try {
    delete process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL;
    assert.equal(
      resolveApiAssetUrl("/uploads/router.webp"),
      "http://localhost:4000/uploads/router.webp",
    );
    assert.equal(
      resolveApiAssetUrl("uploads/router.webp"),
      "http://localhost:4000/uploads/router.webp",
    );
    assert.equal(resolveApiAssetUrl("///"), "");

    process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL =
      "https://cdn.fiberconnect.com.ar/assets/";
    assert.equal(
      resolveApiAssetUrl("/products/mesh.webp"),
      "https://cdn.fiberconnect.com.ar/assets/products/mesh.webp",
    );
    assert.equal(resolveApiAssetUrl("../private/secret.webp"), "");

    process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL = "javascript:alert(1)";
    assert.equal(
      resolveApiAssetUrl("/uploads/fallback.webp"),
      "http://localhost:4000/uploads/fallback.webp",
    );
  } finally {
    if (previous === undefined) {
      delete process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL;
    } else {
      process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL = previous;
    }
  }
});
