import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../../proxy";
import {
  SESSION_HINT_COOKIE,
  SESSION_HINT_VALUE,
} from "../../shared/config/auth-session.config";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

function request(
  url: string,
  cookies: Record<string, string> = {},
): NextRequest {
  const headers = new Headers();
  const cookieHeader = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
  if (cookieHeader) headers.set("cookie", cookieHeader);
  return new NextRequest(url, { headers });
}

function withPanelOnlyEnv(value: string | undefined, run: () => void): void {
  const previous = process.env.NEXT_PUBLIC_PANEL_ONLY;
  try {
    if (value === undefined) {
      delete process.env.NEXT_PUBLIC_PANEL_ONLY;
    } else {
      process.env.NEXT_PUBLIC_PANEL_ONLY = value;
    }
    run();
  } finally {
    if (previous === undefined) {
      delete process.env.NEXT_PUBLIC_PANEL_ONLY;
    } else {
      process.env.NEXT_PUBLIC_PANEL_ONLY = previous;
    }
  }
}

function assertUncachedRedirectHeaders(response: Response): void {
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("vary"), "Cookie");
  assert.equal(
    response.headers.get("x-robots-tag"),
    "noindex, nofollow, noarchive",
  );
}

test("isPanelOnlyMode usa true por defecto y respeta false/0 explícitos", () => {
  assert.equal(isPanelOnlyMode({}), true);
  assert.equal(isPanelOnlyMode({ NEXT_PUBLIC_PANEL_ONLY: "" }), true);
  assert.equal(isPanelOnlyMode({ NEXT_PUBLIC_PANEL_ONLY: "true" }), true);
  assert.equal(isPanelOnlyMode({ NEXT_PUBLIC_PANEL_ONLY: "1" }), true);
  assert.equal(isPanelOnlyMode({ NEXT_PUBLIC_PANEL_ONLY: "false" }), false);
  assert.equal(isPanelOnlyMode({ NEXT_PUBLIC_PANEL_ONLY: " FALSE " }), false);
  assert.equal(isPanelOnlyMode({ NEXT_PUBLIC_PANEL_ONLY: "0" }), false);
  assert.equal(isPanelOnlyMode({ NEXT_PUBLIC_PANEL_ONLY: " 0 " }), false);
});

test("proxy redirige /dashboard a /login cuando no hay sesión ni indicador", () => {
  const response = proxy(
    request("http://localhost:3000/dashboard/orders?page=2"),
  );
  assert.equal(response.status, 307);
  const location = new URL(response.headers.get("location") ?? "");
  assert.equal(location.pathname, "/login");
  assert.equal(location.searchParams.get("next"), "/dashboard/orders?page=2");
  assertUncachedRedirectHeaders(response);
});

test("proxy permite el acceso con cookie de acceso en el mismo host de la API", () => {
  const response = proxy(
    request("http://localhost:3000/dashboard", { access_token: "token" }),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
});

test("proxy usa la cookie indicadora en despliegue cross-subdomain", () => {
  const hinted = proxy(
    request("https://fiberconnect.com.ar/dashboard", {
      [SESSION_HINT_COOKIE]: SESSION_HINT_VALUE,
    }),
  );
  assert.equal(hinted.status, 200);

  const crossHost = proxy(
    request("https://fiberconnect.com.ar/dashboard", { access_token: "token" }),
  );
  assert.equal(crossHost.status, 307);
  assert.equal(
    new URL(crossHost.headers.get("location") ?? "").pathname,
    "/login",
  );

  const hintedCross = proxy(
    request("https://fiberconnect.com.ar/dashboard", {
      [SESSION_HINT_COOKIE]: SESSION_HINT_VALUE,
    }),
  );
  assert.equal(hintedCross.status, 200);
});

test("proxy redirige /login a /dashboard solo si hay cookie de acceso legible e indicador activo", () => {
  const withAccessAndHint = proxy(
    request("http://localhost:3000/login", {
      access_token: "token",
      [SESSION_HINT_COOKIE]: SESSION_HINT_VALUE,
    }),
  );
  assert.equal(withAccessAndHint.status, 307);
  assert.equal(
    new URL(withAccessAndHint.headers.get("location") ?? "").pathname,
    "/dashboard",
  );
  assertUncachedRedirectHeaders(withAccessAndHint);

  const withAccessOnly = proxy(
    request("http://localhost:3000/login", { access_token: "token" }),
  );
  assert.equal(withAccessOnly.status, 200);

  const expiredWithBoth = proxy(
    request("http://localhost:3000/login?session=expired", {
      access_token: "token",
      [SESSION_HINT_COOKIE]: SESSION_HINT_VALUE,
    }),
  );
  assert.equal(expiredWithBoth.status, 200);

  const withHintOnly = proxy(
    request("http://localhost:3000/login", {
      [SESSION_HINT_COOKIE]: SESSION_HINT_VALUE,
    }),
  );
  assert.equal(withHintOnly.status, 200);
});

test("en modo solo panel bloquea rutas públicas y desconocidas sin anexar next", () => {
  withPanelOnlyEnv(undefined, () => {
    const blockedUrls = [
      "http://localhost:3000/",
      "http://localhost:3000/productos",
      "http://localhost:3000/servicios",
      "http://localhost:3000/contacto",
      "http://localhost:3000/quienes-somos",
      "http://localhost:3000/seguimiento",
      "http://localhost:3000/privacidad",
      "http://localhost:3000/terminos",
      "http://localhost:3000/desconocida",
      "http://localhost:3000/dashboardevil",
      "http://localhost:3000/api/health-extra",
      "http://localhost:3000/api/v10/test",
      "http://localhost:3000//evil.com",
      "http://localhost:3000/\\evil.com",
    ];

    for (const url of blockedUrls) {
      const anon = proxy(request(url));
      assert.equal(anon.status, 307, `anon esperaba 307 para ${url}`);
      const anonLocation = new URL(anon.headers.get("location") ?? "");
      assert.equal(anonLocation.pathname, "/login");
      assert.equal(anonLocation.searchParams.get("next"), null);
      assertUncachedRedirectHeaders(anon);

      const authed = proxy(
        request(url, { [SESSION_HINT_COOKIE]: SESSION_HINT_VALUE }),
      );
      assert.equal(authed.status, 307, `authed esperaba 307 para ${url}`);
      const authedLocation = new URL(authed.headers.get("location") ?? "");
      assert.equal(authedLocation.pathname, "/dashboard");
      assert.equal(authedLocation.searchParams.get("next"), null);
      assertUncachedRedirectHeaders(authed);
    }
  });
});

test("en modo solo panel permite rutas permitidas de panel, APIs, SEO y assets", () => {
  withPanelOnlyEnv("true", () => {
    const allowedUrls = [
      "http://localhost:3000/login",
      "http://localhost:3000/api/health",
      "http://localhost:3000/api/v1",
      "http://localhost:3000/api/v1/products",
      "http://localhost:3000/robots.txt",
      "http://localhost:3000/sitemap.xml",
      "http://localhost:3000/favicon.ico",
      "http://localhost:3000/icon.png",
      "http://localhost:3000/apple-icon.png",
      "http://localhost:3000/opengraph-image",
      "http://localhost:3000/logo.svg",
      "http://localhost:3000/logo_dark.svg",
      "http://localhost:3000/_next/static/chunks/main.js",
    ];

    for (const url of allowedUrls) {
      const response = proxy(request(url));
      assert.equal(response.status, 200, `esperaba 200 para ${url}`);
      assert.equal(response.headers.get("location"), null);
    }
  });
});

test("proxy ignora destinos next maliciosos y respeta modo sitio completo (NEXT_PUBLIC_PANEL_ONLY=false)", () => {
  const valid = proxy(request("http://localhost:3000/dashboard"));
  const validLocation = new URL(valid.headers.get("location") ?? "");
  assert.equal(validLocation.searchParams.get("next"), "/dashboard");

  const backslashQuery = proxy(
    request("http://localhost:3000/dashboard?next=/\\evil.com"),
  );
  assert.equal(backslashQuery.status, 307);
  const backslashLocation = new URL(
    backslashQuery.headers.get("location") ?? "",
  );
  assert.equal(backslashLocation.pathname, "/login");
  assert.equal(backslashLocation.searchParams.get("next"), null);

  withPanelOnlyEnv("false", () => {
    const home = proxy(request("http://localhost:3000/"));
    assert.equal(home.status, 200);
    assert.equal(home.headers.get("location"), null);

    const catalog = proxy(request("http://localhost:3000/productos"));
    assert.equal(catalog.status, 200);
    assert.equal(catalog.headers.get("location"), null);

    const evilPrefix = proxy(request("http://localhost:3000/dashboardevil"));
    assert.equal(evilPrefix.status, 200);
    assert.equal(evilPrefix.headers.get("location"), null);

    const protocolRelative = proxy(request("http://localhost:3000//evil.com"));
    assert.equal(protocolRelative.status, 200);
    assert.equal(protocolRelative.headers.get("location"), null);

    const backslashPath = proxy(request("http://localhost:3000/\\evil.com"));
    assert.equal(backslashPath.status, 200);
    assert.equal(backslashPath.headers.get("location"), null);

    const dashboardAnon = proxy(request("http://localhost:3000/dashboard"));
    assert.equal(dashboardAnon.status, 307);
    const dashboardLocation = new URL(
      dashboardAnon.headers.get("location") ?? "",
    );
    assert.equal(dashboardLocation.pathname, "/login");
    assert.equal(dashboardLocation.searchParams.get("next"), "/dashboard");
  });
});
