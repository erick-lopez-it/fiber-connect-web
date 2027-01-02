import { expect, test } from "@playwright/test";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

test.skip(isPanelOnlyMode(), "Sitio público deshabilitado en modo solo panel");

const MOCK_PRODUCT = {
  id: "prod-ax3000",
  sku: "FC-AX3000",
  category: "Routers",
  name: "Router Wi-Fi 6 AX3000",
  description: "Router doble banda Wi-Fi 6",
  price: 85000,
  stock: 5,
  isActive: true,
  imageUrl: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

test("abre y cierra el carrito vacío sin crear un pedido", async ({ page }) => {
  let submitted = false;
  await page.route("**/api/v1/orders", async (route) => {
    submitted = true;
    await route.abort();
  });

  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ }),
  ).toBeEnabled();
  await page.getByRole("button", { name: /Abrir carrito/ }).click();
  const cart = page.getByRole("dialog", { name: /Carrito/ });
  await expect(cart).toBeVisible();
  await expect(cart.getByText("Tu carrito está vacío")).toBeVisible();

  await cart.getByRole("button", { name: "Cerrar carrito" }).click();
  await expect(cart).toHaveCount(0);
  expect(submitted).toBe(false);
});

test("completa el checkout contra /api/v1/orders con Idempotency-Key", async ({
  page,
}) => {
  let capturedHeaders: Record<string, string> = {};
  let capturedBody: Record<string, unknown> | null = null;

  await page.addInitScript(() => {
    window.localStorage.setItem(
      "fiber-connect-cart",
      JSON.stringify({
        state: {
          lines: [{ productId: "prod-ax3000", quantity: 1 }],
        },
        version: 1,
      }),
    );
  });

  await page.route("**/api/v1/products/prod-ax3000", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: MOCK_PRODUCT },
    }),
  );

  await page.route("**/api/v1/orders", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    capturedHeaders = route.request().headers();
    capturedBody = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 201,
      json: {
        success: true,
        data: {
          id: "ord-1",
          orderNumber: "FC-2026-0001",
          type: "PRODUCT",
          status: "PENDING",
          total: 85000,
          items: [],
          createdAt: "2026-12-08T00:00:00.000Z",
        },
      },
    });
  });

  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ }),
  ).toBeEnabled();
  await page.getByRole("button", { name: /Abrir carrito/ }).click();

  const cart = page.getByRole("dialog", { name: /Carrito/ });
  await expect(cart).toBeVisible();
  await expect(cart.getByText("Router Wi-Fi 6 AX3000")).toBeVisible();

  const checkoutBtn = cart.getByRole("button", { name: "Completar orden" });
  await expect(checkoutBtn).toBeEnabled();
  await checkoutBtn.click();

  const orderDialog = page.getByRole("dialog", { name: "Crear orden" });
  await expect(orderDialog).toBeVisible();

  await orderDialog.locator("#customerFirstName").fill("Juan");
  await orderDialog.locator("#customerLastName").fill("Perez");
  await orderDialog.locator("#customerPhone").fill("1155550000");
  await orderDialog.locator("#customerAddress").fill("Av. Siempre Viva 742");
  await orderDialog
    .getByRole("button", { name: "Transferencia bancaria" })
    .click();
  await orderDialog.getByRole("button", { name: "Continuar" }).click();

  await expect(
    page.getByRole("dialog", { name: "Confirmar orden" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();

  await expect(
    page.getByRole("heading", { name: "Orden creada exitosamente" }),
  ).toBeVisible();
  await expect(page.getByText("FC-2026-0001")).toBeVisible();

  expect(capturedHeaders["idempotency-key"]).toBeTruthy();
  expect(capturedBody).toMatchObject({
    type: "PRODUCT",
    customerName: "Juan Perez",
    customerPhone: "1155550000",
    paymentMethod: "TRANSFERENCIA",
    items: [{ productId: "prod-ax3000", quantity: 1 }],
  });
});
