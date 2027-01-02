import { expect, test } from "@playwright/test";
import { isPanelOnlyMode } from "../../shared/config/panel-mode.config";

test.skip(isPanelOnlyMode(), "Sitio público deshabilitado en modo solo panel");

test("consulta el estado de una orden en /seguimiento contra /api/v1/orders/track", async ({
  page,
}) => {
  await page.route("**/api/v1/orders/track*", (route) =>
    route.fulfill({
      status: 200,
      json: {
        success: true,
        data: {
          orderNumber: "FC-1001",
          type: "PRODUCT",
          status: "CONFIRMED",
          isPaid: true,
          total: 85000,
          paymentMethod: "TRANSFERENCIA",
          items: [
            {
              productName: "Router Wi-Fi 6",
              quantity: 1,
              price: 85000,
              subtotal: 85000,
            },
          ],
          createdAt: "2026-12-08T00:00:00.000Z",
        },
      },
    }),
  );

  await page.goto("/seguimiento");
  await page.locator("#track-order-number").fill("FC-1001");
  await page.locator("#track-phone").fill("1155550000");
  await page.getByRole("button", { name: "Consultar estado" }).click();

  await expect(page.getByText("Orden #FC-1001")).toBeVisible();
  await expect(page.getByText("Confirmado")).toBeVisible();
  await expect(page.getByText("Pagado")).toBeVisible();
});

test("envía una consulta en /contacto contra /api/v1/contact", async ({
  page,
}) => {
  let submittedBody: Record<string, unknown> | null = null;
  await page.route("**/api/v1/contact", async (route) => {
    submittedBody = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 201,
      json: { success: true, data: { id: "msg-1" } },
    });
  });

  await page.goto("/contacto");
  await page.locator("#contact-firstName").fill("Juan");
  await page.locator("#contact-lastName").fill("García");
  await page.locator("#contact-email").fill("juan@empresa.com");
  await page.locator("#contact-subject").fill("Consulta técnica");
  await page
    .locator("#contact-message")
    .fill("Necesitamos asesoramiento para red de fibra en oficinas.");
  await page.getByRole("button", { name: "Enviar" }).click();

  await expect(
    page.getByText("¡Mensaje enviado exitosamente! Te contactaremos pronto."),
  ).toBeVisible();
  expect(submittedBody).toMatchObject({
    name: "Juan García",
    email: "juan@empresa.com",
    subject: "Consulta técnica",
  });
});
