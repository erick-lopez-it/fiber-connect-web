import { expect, test } from "@playwright/test";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

test("el endpoint /api/health responde estado operativo sin caché", async ({
  request,
}) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");

  const payload = (await response.json()) as {
    status: string;
    service: string;
    timestamp: string;
    uptimeSeconds: number;
  };
  expect(payload.status).toBe("ok");
  expect(payload.service).toBe("fiber-connect-web");
  expect(Number.isFinite(Date.parse(payload.timestamp))).toBe(true);
  expect(payload.uptimeSeconds).toBeGreaterThanOrEqual(0);
});

test.describe("navegación del sitio público", () => {
  test.skip(
    isPanelOnlyMode(),
    "Sitio público deshabilitado en modo solo panel",
  );

  test("navega desde el inicio al catálogo de productos", async ({ page }) => {
    await page.goto("/");
    await page
      .locator('header a[href="/productos"]')
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/productos$/);
    await expect(
      page.getByRole("heading", { name: "Catálogo de productos", exact: true }),
    ).toBeVisible();
  });

  test("las rutas públicas principales responden 200 con su encabezado", async ({
    page,
  }) => {
    const routes: Array<{ path: string; heading: RegExp | string }> = [
      { path: "/servicios", heading: "Servicios de conectividad" },
      { path: "/quienes-somos", heading: "Quiénes Somos" },
      { path: "/contacto", heading: /Cómo podemos/i },
      { path: "/seguimiento", heading: "Seguimiento de pedido" },
    ];

    for (const { path, heading } of routes) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(
        page.getByRole("heading", { level: 1, name: heading }),
      ).toBeVisible();
    }
  });

  test("el navbar mantiene exactamente el mismo tamaño y posición al cambiar de sección", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const routes = [
      "/",
      "/quienes-somos",
      "/servicios",
      "/productos",
      "/contacto",
    ];

    let baseline: { x: number; width: number; height: number } | null = null;
    for (const route of routes) {
      await page.goto(route);
      const header = page.locator(".floating-header");
      await expect(header).toBeVisible();
      const box = await header.boundingBox();
      expect(box).not.toBeNull();
      if (!box) continue;
      if (!baseline) {
        baseline = { x: box.x, width: box.width, height: box.height };
      } else {
        expect(Math.abs(box.width - baseline.width)).toBeLessThanOrEqual(1);
        expect(Math.abs(box.height - baseline.height)).toBeLessThanOrEqual(1);
        expect(Math.abs(box.x - baseline.x)).toBeLessThanOrEqual(1);
      }
    }
  });
});
