import { expect, test } from "@playwright/test";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

test.skip(!isPanelOnlyMode(), "Solo aplica en modo solo panel");

const BLOCKED_ROUTES = [
  "/",
  "/productos",
  "/servicios",
  "/contacto",
  "/quienes-somos",
  "/seguimiento",
  "/privacidad",
  "/terminos",
  "/ruta-desconocida",
  "/dashboardevil",
] as const;

test("redirige rutas públicas y desconocidas con 307 hacia /login sin next cuando no hay sesión", async ({
  request,
}) => {
  for (const path of BLOCKED_ROUTES) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), `status en ${path}`).toBe(307);

    const headers = response.headers();
    const location = new URL(headers.location ?? "", "http://localhost:3000");
    expect(location.pathname, `destino en ${path}`).toBe("/login");
    expect(location.searchParams.get("next"), `sin next en ${path}`).toBeNull();
    expect(headers["cache-control"]).toContain("private");
    expect(headers["cache-control"]).toContain("no-store");
    expect(headers.vary?.toLowerCase()).toContain("cookie");
    expect(headers["x-robots-tag"]).toContain("noindex");
    expect(headers["x-robots-tag"]).toContain("nofollow");
  }
});

test("redirige rutas bloqueadas hacia /dashboard cuando existe indicador de sesión", async ({
  request,
}) => {
  for (const path of ["/", "/productos", "/seguimiento", "/unknown"]) {
    const response = await request.get(path, {
      maxRedirects: 0,
      headers: { cookie: "fc_session=1" },
    });
    expect(response.status(), `status con sesión en ${path}`).toBe(307);

    const headers = response.headers();
    const location = new URL(headers.location ?? "", "http://localhost:3000");
    expect(location.pathname, `destino con sesión en ${path}`).toBe(
      "/dashboard",
    );
    expect(location.searchParams.get("next")).toBeNull();
    expect(headers["cache-control"]).toContain("private");
    expect(headers["cache-control"]).toContain("no-store");
    expect(headers.vary?.toLowerCase()).toContain("cookie");
    expect(headers["x-robots-tag"]).toContain("noindex");
  }
});

test("/robots.txt bloquea la indexación y /sitemap.xml no expone URLs públicas", async ({
  request,
}) => {
  const robotsResponse = await request.get("/robots.txt", { maxRedirects: 0 });
  expect(robotsResponse.status()).toBe(200);
  const robotsBody = await robotsResponse.text();
  expect(robotsBody).toContain("Disallow: /");
  expect(robotsBody).not.toContain("Sitemap:");

  const sitemapResponse = await request.get("/sitemap.xml", {
    maxRedirects: 0,
  });
  expect(sitemapResponse.status()).toBe(200);
  const sitemapBody = await sitemapResponse.text();
  expect(sitemapBody).not.toContain("<url>");
});

test("permite /logo.svg, /logo_dark.svg y /api/health en modo solo panel", async ({
  request,
}) => {
  const logoResponse = await request.get("/logo.svg", { maxRedirects: 0 });
  expect(logoResponse.status()).toBe(200);
  expect(logoResponse.headers()["cache-control"]).toContain("max-age=86400");

  const darkLogoResponse = await request.get("/logo_dark.svg", {
    maxRedirects: 0,
  });
  expect(darkLogoResponse.status()).toBe(200);
  expect(darkLogoResponse.headers()["cache-control"]).toContain(
    "max-age=86400",
  );

  const healthResponse = await request.get("/api/health", { maxRedirects: 0 });
  expect(healthResponse.status()).toBe(200);
});

test("navegar a / sin sesión aterriza en /login sin bucles de redirección", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});
