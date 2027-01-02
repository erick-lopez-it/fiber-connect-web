import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveApiAssetUrl } from "../../shared/config/api.config";
import {
  ApiError,
  apiClient,
  apiClientWithMeta,
  apiGet,
} from "../../shared/utils/api-client";
import { getErrorMessage } from "../../shared/utils/error-handler";

test("envía formularios sin sobrescribir el tipo multipart del navegador", async (t) => {
  const body = new FormData();
  body.append("name", "Producto de prueba");
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: RequestInfo | URL, request?: RequestInit) => {
      assert.equal(request?.body, body);
      assert.equal(new Headers(request?.headers).has("Content-Type"), false);
      return Response.json({ success: true, data: { id: "producto-prueba" } });
    },
  );

  const result = await apiClient("/api/v1/products", { method: "POST", body });
  assert.deepEqual(result, { id: "producto-prueba" });
});

test("no adjunta Content-Type en peticiones GET sin cuerpo", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: RequestInfo | URL, request?: RequestInit) => {
      assert.equal(new Headers(request?.headers).has("Content-Type"), false);
      return Response.json({ success: true, data: [] });
    },
  );

  const result = await apiGet("/api/v1/products");
  assert.deepEqual(result, []);
});

test("propaga la cancelación cuando también hay un tiempo límite", async (t) => {
  const controller = new AbortController();
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: RequestInfo | URL, request?: RequestInit) => {
      controller.abort();
      assert.equal(request?.signal?.aborted, true);
      throw request?.signal?.reason;
    },
  );

  await assert.rejects(
    apiClient("/api/v1/products", { signal: controller.signal }),
    {
      details: { aborted: true },
    },
  );
});

test("apiClientWithMeta envuelve errores de red como ApiError y no filtra skipAuthRefresh", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: RequestInfo | URL, request?: RequestInit) => {
      assert.equal("skipAuthRefresh" in (request ?? {}), false);
      throw new TypeError("Failed to fetch");
    },
  );

  await assert.rejects(
    apiClientWithMeta("/api/v1/audit", { skipAuthRefresh: true }),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.statusCode, 0);
      assert.equal(error.details?.networkError, true);
      return true;
    },
  );
});

test("refresca la sesión ante 401 y reintenta la petición original una vez", async (t) => {
  const calls: Array<{
    url: string;
    method: string;
    credentials?: RequestCredentials;
  }> = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: RequestInfo | URL, request?: RequestInit) => {
      const target = String(url);
      const method = request?.method ?? "GET";
      calls.push({ url: target, method, credentials: request?.credentials });
      if (target.endsWith("/api/v1/products")) {
        if (
          calls.filter((call) => call.url.endsWith("/api/v1/products"))
            .length === 1
        ) {
          return Response.json({ detail: "Sesión expirada" }, { status: 401 });
        }
        return Response.json({ success: true, data: [{ id: "p-1" }] });
      }
      if (target.endsWith("/api/v1/auth/refresh")) {
        return Response.json({ success: true, data: { refreshed: true } });
      }
      throw new Error(`URL inesperada: ${target}`);
    },
  );

  const result = await apiGet<Array<{ id: string }>>("/api/v1/products");
  assert.deepEqual(result, [{ id: "p-1" }]);
  assert.equal(calls.length, 3);
  assert.match(calls[0].url, /\/api\/v1\/products$/);
  assert.match(calls[1].url, /\/api\/v1\/auth\/refresh$/);
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[1].credentials, "include");
  assert.match(calls[2].url, /\/api\/v1\/products$/);
});

test("skipAuthRefresh evita el refresh y propaga el 401", async (t) => {
  let refreshCalled = false;
  t.mock.method(globalThis, "fetch", async (url: RequestInfo | URL) => {
    if (String(url).includes("/auth/refresh")) {
      refreshCalled = true;
    }
    return Response.json({ detail: "No autorizado" }, { status: 401 });
  });

  await assert.rejects(
    apiClient("/api/v1/auth/me", { skipAuthRefresh: true }),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.statusCode, 401);
      return true;
    },
  );
  assert.equal(refreshCalled, false);
});

test("resolveApiAssetUrl permite http/https y bloquea protocolos peligrosos", () => {
  assert.equal(resolveApiAssetUrl("javascript:alert(1)"), "");
  assert.equal(resolveApiAssetUrl("data:text/html,<script>"), "");
  assert.equal(
    resolveApiAssetUrl("/uploads/avatar.webp"),
    "http://localhost:4000/uploads/avatar.webp",
  );
});

test("getErrorMessage preserva mensajes específicos de 401, 404 y 409", () => {
  assert.equal(
    getErrorMessage(new ApiError(401, "Credenciales inválidas.")),
    "Credenciales inválidas.",
  );
  assert.equal(
    getErrorMessage(
      new ApiError(404, "No se encontró un pedido con ese número y teléfono."),
    ),
    "No se encontró un pedido con ese número y teléfono.",
  );
  assert.equal(
    getErrorMessage(
      new ApiError(409, "No se puede eliminar un producto con órdenes."),
    ),
    "No se puede eliminar un producto con órdenes.",
  );
});
