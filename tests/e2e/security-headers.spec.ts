import { expect, test } from "@playwright/test";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

test("la raíz emite cabeceras de seguridad endurecidas y oculta X-Powered-By", async ({
  request,
}) => {
  const panelOnly = isPanelOnlyMode();
  const response = await request.get("/", { maxRedirects: 0 });
  expect(response.status()).toBe(panelOnly ? 307 : 200);

  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["content-security-policy"]).toContain("frame-src 'self'");
  expect(headers["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers["content-security-policy"]).not.toMatch(
    /img-src [^;]*\bhttps:(?:\s|$|;)/,
  );
  expect(headers["content-security-policy"]).not.toMatch(
    /media-src [^;]*\bhttps:(?:\s|$|;)/,
  );
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  expect(headers["cross-origin-resource-policy"]).toBe("same-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["x-powered-by"]).toBeUndefined();

  if (panelOnly) {
    const location = new URL(headers.location ?? "", "http://localhost:3000");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBeNull();
    expect(headers["cache-control"]).toContain("private");
    expect(headers["cache-control"]).toContain("no-store");
    expect(headers.vary?.toLowerCase()).toContain("cookie");
    expect(headers["x-robots-tag"]).toContain("noindex");
    expect(headers["x-robots-tag"]).toContain("nofollow");
  }
});

test("/login y /dashboard aplican Cache-Control: private, no-store y X-Robots-Tag", async ({
  request,
}) => {
  const loginResponse = await request.get("/login", { maxRedirects: 0 });
  expect(loginResponse.status()).toBe(200);

  const loginHeaders = loginResponse.headers();
  expect(loginHeaders["content-security-policy"]).toContain(
    "default-src 'self'",
  );
  expect(loginHeaders["x-frame-options"]).toBe("DENY");
  expect(loginHeaders["x-content-type-options"]).toBe("nosniff");
  expect(loginHeaders["cross-origin-opener-policy"]).toBe("same-origin");
  expect(loginHeaders["cross-origin-resource-policy"]).toBe("same-origin");
  expect(loginHeaders["cache-control"]).toContain("private");
  expect(loginHeaders["cache-control"]).toContain("no-store");
  expect(loginHeaders["x-robots-tag"]).toContain("noindex");
  expect(loginHeaders["x-robots-tag"]).toContain("nofollow");

  const dashboardRedirect = await request.get("/dashboard", {
    maxRedirects: 0,
  });
  expect(dashboardRedirect.status()).toBe(307);
  expect(dashboardRedirect.headers().location).toContain(
    "/login?next=%2Fdashboard",
  );
  expect(dashboardRedirect.headers()["x-frame-options"]).toBe("DENY");
  expect(dashboardRedirect.headers()["x-content-type-options"]).toBe("nosniff");
  expect(dashboardRedirect.headers()["content-security-policy"]).toContain(
    "default-src 'self'",
  );
  expect(dashboardRedirect.headers()["cache-control"]).toContain("private");
  expect(dashboardRedirect.headers()["cache-control"]).toContain("no-store");
  expect(dashboardRedirect.headers()["x-robots-tag"]).toContain("noindex");

  const dashboardWithHint = await request.get("/dashboard", {
    maxRedirects: 0,
    headers: { cookie: "fc_session=1" },
  });
  expect(dashboardWithHint.status()).toBe(200);
  expect(dashboardWithHint.headers()["cache-control"]).toContain("private");
  expect(dashboardWithHint.headers()["cache-control"]).toContain("no-store");
  expect(dashboardWithHint.headers()["x-robots-tag"]).toContain("noindex");
  expect(dashboardWithHint.headers()["x-frame-options"]).toBe("DENY");
  expect(dashboardWithHint.headers()["x-content-type-options"]).toBe("nosniff");
});
