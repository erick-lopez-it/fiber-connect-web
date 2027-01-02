import { expect, test } from "@playwright/test";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

test.skip(isPanelOnlyMode(), "Sitio público deshabilitado en modo solo panel");

const MOCK_PRODUCTS = [
  {
    id: "prod-ax3000",
    sku: "FC-AX3000",
    category: "Routers",
    name: "Router Wi-Fi 6 AX3000",
    description: "Router doble banda Wi-Fi 6 de alta cobertura",
    price: 85000,
    stock: 5,
    isActive: true,
    imageUrl: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "prod-mesh-duo",
    sku: "FC-MESH-2",
    category: "Mesh",
    name: "Sistema Mesh Dual Pack",
    description: "Cobertura Wi-Fi uniforme para todo el hogar",
    price: 120000,
    stock: 3,
    isActive: true,
    imageUrl: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  },
];

test("el catálogo responde desde una URL directa y permite agregar al carrito", async ({
  page,
}) => {
  await page.route("**/api/v1/products/categories", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: ["Routers", "Mesh"] },
    }),
  );

  await page.route("**/api/v1/products*", (route) => {
    const url = route.request().url();
    if (url.includes("/categories")) return route.fallback();
    return route.fulfill({
      status: 200,
      json: { success: true, data: MOCK_PRODUCTS },
    });
  });

  const response = await page.goto("/productos");
  expect(response?.ok()).toBe(true);

  await expect(
    page.getByRole("heading", { name: "Catálogo de productos", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("status", { name: "Cargando catálogo" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("status", { name: "Cargando productos" }),
  ).toHaveCount(0);

  await expect(
    page.getByRole("button", { name: "Reintentar catálogo" }),
  ).toHaveCount(0);

  await expect(
    page.getByRole("heading", { name: "Router Wi-Fi 6 AX3000" }),
  ).toBeVisible();

  const addButton = page.getByRole("button", {
    name: "Agregar Router Wi-Fi 6 AX3000 al carrito",
  });
  await expect(addButton).toBeEnabled();
  await addButton.click();

  await expect(
    page.getByRole("button", {
      name: "Abrir carrito, 1 productos seleccionados",
    }),
  ).toBeVisible();
});

test("muestra error explícito cuando falla la carga y permite reintentar", async ({
  page,
}) => {
  let attempts = 0;

  await page.route("**/api/v1/products/categories", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: ["Routers", "Mesh"] },
    }),
  );

  await page.route("**/api/v1/products*", (route) => {
    const url = route.request().url();
    if (url.includes("/categories")) return route.fallback();
    attempts += 1;
    if (attempts === 1) {
      return route.fulfill({
        status: 503,
        json: { detail: "Catálogo temporalmente no disponible" },
      });
    }
    return route.fulfill({
      status: 200,
      json: { success: true, data: MOCK_PRODUCTS },
    });
  });

  await page.goto("/productos");

  const retryButton = page.getByRole("button", { name: "Reintentar catálogo" });
  await expect(retryButton).toBeVisible();
  await retryButton.click();

  await expect(
    page.getByRole("heading", { name: "Router Wi-Fi 6 AX3000" }),
  ).toBeVisible();
  expect(attempts).toBeGreaterThanOrEqual(2);
});
