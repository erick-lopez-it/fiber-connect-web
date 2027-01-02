import { expect, test } from "@playwright/test";

test("redirige /dashboard a /login cuando no hay cookie de sesión", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" }),
  ).toBeVisible();
});

test("muestra error recuperable en /dashboard cuando /api/v1/auth/me no está disponible", async ({
  context,
  page,
  baseURL,
}) => {
  await context.addCookies([
    {
      name: "access_token",
      value: "e2e-probe",
      url: baseURL || "http://localhost:3000",
    },
  ]);

  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 503,
      json: { detail: "Servicio no disponible" },
    }),
  );

  await page.goto("/dashboard");

  await expect(
    page.getByRole("heading", { name: "No pudimos comprobar tu sesión" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Reintentar sesión" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("permite iniciar sesión con verificación OTP y acceder al panel", async ({
  context,
  page,
  baseURL,
}) => {
  let verified = false;
  const appUrl = baseURL || "http://localhost:3000";

  await page.route("**/api/v1/auth/me", (route) => {
    if (!verified) {
      return route.fulfill({
        status: 401,
        json: { detail: "No autenticado" },
      });
    }
    return route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          user: {
            id: "u-admin",
            email: "admin@fiberconnect.com.ar",
            name: "Admin E2E",
            role: "SUPER_ADMIN",
          },
        },
      },
    });
  });

  await page.route("**/api/v1/auth/login", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          requiresOtp: true,
          email: "admin@fiberconnect.com.ar",
        },
      },
    }),
  );

  await page.route("**/api/v1/auth/verify-otp", async (route) => {
    verified = true;
    await context.addCookies([
      {
        name: "access_token",
        value: "e2e-session-token",
        url: appUrl,
      },
    ]);
    await route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          user: {
            id: "u-admin",
            email: "admin@fiberconnect.com.ar",
            name: "Admin E2E",
            role: "SUPER_ADMIN",
          },
        },
      },
    });
  });

  await page.route("**/api/v1/permissions", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: { ADMIN: {} } },
    }),
  );

  await page.route("**/api/v1/settings*", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: {} },
    }),
  );

  await page.route("**/api/v1/orders*", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: [] },
    }),
  );

  await page.route("**/api/v1/dashboard/summary*", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          range: "14d",
          kpis: {
            totalRevenue: 0,
            paidRevenue: 0,
            pendingRevenue: 0,
            totalOrders: 0,
            pendingOrders: 0,
            completedOrders: 0,
            cancelledOrders: 0,
            averageTicket: 0,
            activeProducts: 0,
            lowStockProducts: 0,
            outOfStockProducts: 0,
            activeServices: 0,
            pendingQuotes: 0,
            totalCustomers: 0,
            revenueDeltaPercent: null,
            ordersDeltaPercent: null,
          },
          series: [],
          stageBreakdown: [],
          attentionItems: {
            unpaidConfirmedOrders: [],
            lowStockList: [],
            expiringQuotes: [],
            todayScheduledServices: [],
          },
        },
      },
    }),
  );

  await page.goto("/login");
  await page.locator("#login-email").fill("admin@fiberconnect.com.ar");
  await page.locator("#login-password").fill("ClaveSegura123!");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await expect(
    page.getByRole("heading", {
      name: "Escribe el código que hemos enviado a",
    }),
  ).toBeVisible();

  await page
    .getByRole("textbox", { name: /Código de verificación/i })
    .fill("123456");

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "No pudimos comprobar tu sesión" }),
  ).toHaveCount(0);
});

test("admite despliegue cross-subdomain con cookie indicadora fc_session=1 sin access_token", async ({
  context,
  page,
  baseURL,
}) => {
  const appUrl = baseURL || "http://localhost:3000";

  await context.addCookies([
    {
      name: "fc_session",
      value: "1",
      url: appUrl,
    },
  ]);

  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          user: {
            id: "u-cross",
            email: "admin@fiberconnect.com.ar",
            name: "Admin Cross",
            role: "SUPER_ADMIN",
          },
        },
      },
    }),
  );

  await page.route("**/api/v1/permissions", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: { ADMIN: {} } },
    }),
  );

  await page.route("**/api/v1/settings*", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: {} },
    }),
  );

  await page.route("**/api/v1/orders*", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: [] },
    }),
  );

  await page.route("**/api/v1/dashboard/summary*", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          range: "14d",
          kpis: {
            totalRevenue: 0,
            paidRevenue: 0,
            pendingRevenue: 0,
            totalOrders: 0,
            pendingOrders: 0,
            completedOrders: 0,
            cancelledOrders: 0,
            averageTicket: 0,
            activeProducts: 0,
            lowStockProducts: 0,
            outOfStockProducts: 0,
            activeServices: 0,
            pendingQuotes: 0,
            totalCustomers: 0,
            revenueDeltaPercent: null,
            ordersDeltaPercent: null,
          },
          series: [],
          stageBreakdown: [],
          attentionItems: {
            unpaidConfirmedOrders: [],
            lowStockList: [],
            expiringQuotes: [],
            todayScheduledServices: [],
          },
        },
      },
    }),
  );

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "No pudimos comprobar tu sesión" }),
  ).toHaveCount(0);
});

test("limpia fc_session=1 caducada tras 401 y redirige a /login sin bucle", async ({
  context,
  page,
  baseURL,
}) => {
  const appUrl = baseURL || "http://localhost:3000";

  await context.addCookies([
    {
      name: "fc_session",
      value: "1",
      url: appUrl,
    },
  ]);

  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 401,
      json: { detail: "Sesión expirada" },
    }),
  );

  await page.route("**/api/v1/auth/refresh", (route) =>
    route.fulfill({
      status: 401,
      json: { detail: "Refresh inválido" },
    }),
  );

  await page.goto("/dashboard");
  await expect(page).toHaveURL(
    /\/login(\?(next=%2Fdashboard|session=expired))?$/,
  );
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" }),
  ).toBeVisible();

  const cookies = await context.cookies(appUrl);
  const hint = cookies.find((cookie) => cookie.name === "fc_session");
  expect(hint?.value ?? "").not.toBe("1");
});

test("no queda en bucle de carga con cookie HttpOnly access_token vencida tras 401", async ({
  context,
  page,
  baseURL,
}) => {
  const appUrl = baseURL || "http://localhost:3000";

  await context.addCookies([
    {
      name: "access_token",
      value: "stale-old-token",
      url: appUrl,
      httpOnly: true,
    },
  ]);

  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 401,
      json: { detail: "Sesión expirada" },
    }),
  );

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?session=expired$/);
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" }),
  ).toBeVisible();
});

test("no entra en bucle /login?session=expired <-> /dashboard si /auth/me devuelve 401 tras OTP", async ({
  page,
}) => {
  let dashboardNavCount = 0;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame() && frame.url().includes("/dashboard")) {
      dashboardNavCount += 1;
    }
  });

  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 401,
      json: { detail: "Token de sesión inválido o expirado." },
    }),
  );

  await page.route("**/api/v1/auth/refresh", (route) =>
    route.fulfill({
      status: 401,
      json: { detail: "Refresh inválido" },
    }),
  );

  await page.route("**/api/v1/auth/login", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          requiresOtp: true,
          email: "admin@fiberconnect.com.ar",
        },
      },
    }),
  );

  await page.route("**/api/v1/auth/verify-otp", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          user: {
            id: "u-loop",
            email: "admin@fiberconnect.com.ar",
            name: "Admin Loop",
            role: "SUPER_ADMIN",
          },
        },
      },
    }),
  );

  await page.goto("/login");
  await page.locator("#login-email").fill("admin@fiberconnect.com.ar");
  await page.locator("#login-password").fill("ClaveSegura123!");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Escribe el código que hemos enviado a",
    }),
  ).toBeVisible();

  await page
    .getByRole("textbox", { name: /Código de verificación/i })
    .fill("123456");

  await expect(page).toHaveURL(/\/login\?session=expired$/);
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/login\?session=expired$/);
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" }),
  ).toBeVisible();
  expect(dashboardNavCount).toBeLessThanOrEqual(2);
});

test("OTP no muestra guión, muestra error inline ante código inválido y auto-verifica al corregirlo", async ({
  context,
  page,
  baseURL,
}) => {
  let verified = false;
  let attempts = 0;
  const appUrl = baseURL || "http://localhost:3000";

  await page.route("**/api/v1/auth/me", (route) => {
    if (!verified) {
      return route.fulfill({
        status: 401,
        json: { detail: "No autenticado" },
      });
    }
    return route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          user: {
            id: "u-admin",
            email: "admin@fiberconnect.com.ar",
            name: "Admin OTP",
            role: "SUPER_ADMIN",
          },
        },
      },
    });
  });

  await page.route("**/api/v1/auth/login", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          requiresOtp: true,
          email: "admin@fiberconnect.com.ar",
        },
      },
    }),
  );

  await page.route("**/api/v1/auth/verify-otp", async (route) => {
    attempts += 1;
    const body = route.request().postDataJSON() as { code?: string };
    if (body?.code !== "654321") {
      return route.fulfill({
        status: 400,
        json: { detail: "Código inválido" },
      });
    }
    verified = true;
    await context.addCookies([
      {
        name: "access_token",
        value: "e2e-session-token",
        url: appUrl,
      },
    ]);
    return route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          user: {
            id: "u-admin",
            email: "admin@fiberconnect.com.ar",
            name: "Admin OTP",
            role: "SUPER_ADMIN",
          },
        },
      },
    });
  });

  await page.route("**/api/v1/permissions", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: { ADMIN: {} } },
    }),
  );

  await page.route("**/api/v1/settings*", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: {} },
    }),
  );

  await page.route("**/api/v1/orders*", (route) =>
    route.fulfill({
      status: 200,
      json: { success: true, data: [] },
    }),
  );

  await page.route("**/api/v1/dashboard/summary*", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          range: "14d",
          kpis: {
            totalRevenue: 0,
            paidRevenue: 0,
            pendingRevenue: 0,
            totalOrders: 0,
            pendingOrders: 0,
            completedOrders: 0,
            cancelledOrders: 0,
            averageTicket: 0,
            activeProducts: 0,
            lowStockProducts: 0,
            outOfStockProducts: 0,
            activeServices: 0,
            pendingQuotes: 0,
            totalCustomers: 0,
            revenueDeltaPercent: null,
            ordersDeltaPercent: null,
          },
          series: [],
          stageBreakdown: [],
          attentionItems: {
            unpaidConfirmedOrders: [],
            lowStockList: [],
            expiringQuotes: [],
            todayScheduledServices: [],
          },
        },
      },
    }),
  );

  await page.goto("/login");
  await page.locator("#login-email").fill("admin@fiberconnect.com.ar");
  await page.locator("#login-password").fill("ClaveSegura123!");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await expect(
    page.getByRole("heading", {
      name: "Escribe el código que hemos enviado a ad***@f***.com.ar",
    }),
  ).toBeVisible();
  await expect(page.getByText("admin@fiberconnect.com.ar")).toHaveCount(0);

  await expect(page.getByText("6 dígitos")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Siguiente" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Reenviar código/ }),
  ).toBeVisible();
  await expect(
    page.locator("form").getByText("–", { exact: true }),
  ).toHaveCount(0);

  const otpInput = page.getByRole("textbox", {
    name: /Código de verificación/i,
  });
  await otpInput.fill("111111");

  await expect(page.locator("#login-otp-error")).toHaveText("Código inválido");
  await expect(otpInput).toHaveAttribute("aria-invalid", "true");
  expect(attempts).toBe(1);

  await otpInput.fill("654321");
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(attempts).toBe(2);
});
