import { expect, test } from "@playwright/test";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

test.skip(isPanelOnlyMode(), "Sitio público deshabilitado en modo solo panel");

test("permite saltar al contenido principal con el teclado", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", {
    name: "Saltar al contenido principal",
  });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main-content")).toBeFocused();
});

test("alterna el tema oscuro y lo persiste al recargar", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  const initialDark = await html.evaluate((el) =>
    el.classList.contains("dark"),
  );

  const themeButton = page.getByRole("button", {
    name: /Cambiar a modo (oscuro|claro)/,
  });
  await expect(themeButton).toBeEnabled();
  await themeButton.click();

  const toggledDark = await html.evaluate((el) =>
    el.classList.contains("dark"),
  );
  expect(toggledDark).toBe(!initialDark);

  await page.reload();
  const persistedDark = await html.evaluate((el) =>
    el.classList.contains("dark"),
  );
  expect(persistedDark).toBe(toggledDark);
});

test("detecta automáticamente el modo oscuro del sistema y permite volver a seguirlo", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  const html = page.locator("html");
  await expect(html).toHaveClass(/dark/);

  const themeButton = page.getByRole("button", {
    name: "Cambiar a modo claro",
  });
  await expect(themeButton).toBeEnabled();

  await themeButton.click();
  await expect(html).not.toHaveClass(/dark/);

  await page.reload();
  await expect(html).not.toHaveClass(/dark/);

  await page.getByRole("button", { name: "Cambiar a modo oscuro" }).click();
  await expect(html).toHaveClass(/dark/);

  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).not.toHaveClass(/dark/);
});

test("cierra el diálogo nativo del carrito al presionar Escape o hacer clic fuera", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ }),
  ).toBeEnabled();
  const openCartButton = page.getByRole("button", { name: /Abrir carrito/ });
  await openCartButton.click();

  const cart = page.getByRole("dialog", { name: /Carrito/ });
  await expect(cart).toBeVisible();

  const dialogBox = await cart.boundingBox();
  const viewportWidth = page.viewportSize()?.width ?? 1280;
  const viewportHeight = page.viewportSize()?.height ?? 720;
  expect(dialogBox).not.toBeNull();
  expect(dialogBox?.width ?? viewportWidth).toBeLessThanOrEqual(460);
  expect(dialogBox?.x ?? 0).toBeGreaterThanOrEqual(viewportWidth - 480);
  expect(dialogBox?.y ?? 0).toBeGreaterThanOrEqual(6);
  expect(dialogBox?.height ?? viewportHeight).toBeLessThanOrEqual(
    viewportHeight - 12,
  );

  await page.mouse.click(40, 200);
  await expect(cart).toHaveCount(0);

  await openCartButton.click();
  await expect(cart).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cart).toHaveCount(0);
});

test("mantiene el carrito flotante con márgenes simétricos en móvil", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(
    page.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ }),
  ).toBeEnabled();

  await page.getByRole("button", { name: /Abrir carrito/ }).click();
  const cart = page.getByRole("dialog", { name: /Carrito/ });
  await expect(cart).toBeVisible();

  const dialogBox = await cart.boundingBox();
  expect(dialogBox).not.toBeNull();
  expect(dialogBox?.width ?? 0).toBeGreaterThanOrEqual(365);
  expect(dialogBox?.width ?? 390).toBeLessThanOrEqual(380);
  expect(dialogBox?.x ?? 0).toBeGreaterThanOrEqual(6);
  expect(dialogBox?.x ?? 390).toBeLessThanOrEqual(12);
  expect(dialogBox?.y ?? 0).toBeGreaterThanOrEqual(6);
  expect(dialogBox?.y ?? 844).toBeLessThanOrEqual(12);
  expect(dialogBox?.height ?? 844).toBeLessThanOrEqual(844 - 12);

  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);

  await cart.getByRole("button", { name: "Cerrar carrito" }).click();
  await expect(cart).toHaveCount(0);
});

test("mantiene el layout sin desbordamiento horizontal y abre el menú debajo del navbar en móvil", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);

  await expect(
    page.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ }),
  ).toBeEnabled();

  const menuBtn = page.getByRole("button", {
    name: "Abrir menú de navegación",
  });
  await expect(menuBtn).toBeVisible();
  await menuBtn.click();

  const mobileNav = page.getByRole("navigation", { name: "Navegación móvil" });
  await expect(mobileNav).toBeVisible();

  const headerBar = page.locator(".floating-header");
  await expect(headerBar).toBeVisible();

  const headerBox = await headerBar.boundingBox();
  const menuBox = await mobileNav.boundingBox();
  expect(headerBox).not.toBeNull();
  expect(menuBox).not.toBeNull();
  expect(menuBox?.y ?? 0).toBeGreaterThanOrEqual(
    (headerBox?.y ?? 0) + (headerBox?.height ?? 0) - 1,
  );

  const closeBtn = page.getByRole("button", {
    name: "Cerrar menú de navegación",
  });
  await expect(closeBtn).toBeVisible();
  await closeBtn.click();
  await expect(mobileNav).toHaveCount(0);
});
