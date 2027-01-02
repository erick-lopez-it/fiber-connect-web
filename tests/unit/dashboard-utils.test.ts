import assert from "node:assert/strict";
import test from "node:test";
import { aggregateCustomersFromOrders } from "../../features/customers/customers.utils";
import type {
  ProductOrder,
  ServiceOrder,
} from "../../features/orders/orders.types";
import { calculateAdjustedPrice } from "../../features/products/products-price.utils";
import { buildNextQuoteNumber } from "../../features/quotes/hooks/use-quotes";
import { calculateQuoteTotals } from "../../features/quotes/quotes.types";
import {
  capitalizeFirst,
  findScheduleOverlaps,
  formatSpanishDate,
  formatSpanishMonthYear,
  getYearMonths,
  normalizeDateKey,
} from "../../features/schedule/schedule.utils";
import {
  DEFAULT_ADMIN_PERMISSIONS,
  getPermissionIdForHref,
  hasModulePermission,
  ROLE_PERMISSION_PRESETS,
} from "../../features/users/users-permissions";
import {
  extractUnknownTemplateVars,
  parseWhatsAppSegments,
} from "../../features/whatsapp/whatsapp.utils";
import {
  buildWhatsAppPreviewContext,
  getActiveWhatsAppFormats,
  toggleWhatsAppFormat,
} from "../../features/whatsapp/whatsapp-editor.utils";
import { formatToastText } from "../../shared/ui/toast";
import {
  buildCsvContent,
  sanitizeCsvCell,
} from "../../shared/utils/csv-export";
import {
  isGmailAddress,
  isValidCellphone,
  isValidEmail,
  parseOtpDigits,
  validateLoginField,
  validateProductFormField,
} from "../../shared/utils/form-validation";
import {
  buildWhatsAppUrl,
  renderWhatsAppTemplate,
} from "../../shared/utils/whatsapp-templates";

test("calculateQuoteTotals computes subtotal, discount, tax, and clamps bounds", () => {
  const totals = calculateQuoteTotals(
    [
      {
        id: "1",
        kind: "PRODUCT",
        name: "Router",
        description: "",
        quantity: 2,
        unitPrice: 1000,
      },
      {
        id: "2",
        kind: "SERVICE",
        name: "Instalación",
        description: "",
        quantity: 1,
        unitPrice: 500,
      },
    ],
    10,
    21,
  );

  assert.equal(totals.subtotal, 2500);
  assert.equal(totals.discountAmount, 250);
  assert.equal(totals.taxableBase, 2250);
  assert.equal(totals.taxAmount, 472.5);
  assert.equal(totals.total, 2722.5);

  const empty = calculateQuoteTotals([], 150, -5);
  assert.equal(empty.total, 0);
});

test("CSV export neutralizes formula injection and escapes quotes/commas", () => {
  assert.equal(sanitizeCsvCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  assert.equal(sanitizeCsvCell("+123"), "'+123");
  assert.equal(sanitizeCsvCell("-50"), "'-50");
  assert.equal(sanitizeCsvCell("@cmd"), "'@cmd");
  assert.equal(sanitizeCsvCell(" =1+1"), "' =1+1");
  assert.equal(sanitizeCsvCell("  +SUM(A1)"), "'  +SUM(A1)");
  assert.equal(sanitizeCsvCell("\t@cmd"), "'\t@cmd");
  assert.equal(sanitizeCsvCell('Fibra, "Pro"'), '"Fibra, ""Pro"""');

  const csv = buildCsvContent(["Nombre", "Monto"], [["Juan, Perez", "=1+1"]]);
  assert.ok(csv.startsWith("\uFEFFNombre,Monto\r\n"));
  assert.ok(csv.includes('"Juan, Perez",\'=1+1'));
});

test("aggregateCustomersFromOrders deduplicates by email/phone and excludes cancelled totals", () => {
  const productOrders: ProductOrder[] = [
    {
      id: "p1",
      orderNumber: "1001",
      customerName: "Ana Gómez",
      customerPhone: "+54 9 11 5555-1234",
      customerEmail: "ANA@example.com",
      customerAddress: "Av. Siempre Viva 100",
      total: 10000,
      status: "COMPLETED",
      paymentMethod: "TRANSFERENCIA",
      isPaid: true,
      whatsappSent: true,
      createdAt: "2026-11-20T10:00:00Z",
      updatedAt: "2026-11-20T10:00:00Z",
    },
    {
      id: "p2",
      orderNumber: "1002",
      customerName: "Ana Gomez",
      customerPhone: null,
      customerEmail: "ana@example.com",
      customerAddress: null,
      total: 5000,
      status: "CANCELLED",
      paymentMethod: "EFECTIVO",
      isPaid: false,
      whatsappSent: false,
      createdAt: "2026-11-21T10:00:00Z",
      updatedAt: "2026-11-21T10:00:00Z",
    },
  ];

  const serviceOrders: ServiceOrder[] = [
    {
      id: "s1",
      orderNumber: "2001",
      serviceId: "svc-1",
      serviceName: "Instalación FTTH",
      customerName: "Ana Gómez",
      customerPhone: "1155551234",
      customerEmail: "ana@example.com",
      customerAddress: null,
      message: null,
      preferredDate: "2026-11-25",
      preferredTime: "10:00",
      total: 4000,
      paymentMethod: "EFECTIVO",
      isPaid: false,
      status: "PENDING",
      createdAt: "2026-11-22T10:00:00Z",
      updatedAt: "2026-11-22T10:00:00Z",
    },
  ];

  const summary = aggregateCustomersFromOrders(productOrders, serviceOrders);
  assert.equal(summary.length, 1);
  assert.equal(summary[0].ordersCount, 3);
  assert.equal(summary[0].totalSpent, 14000);
  assert.equal(summary[0].paidAmount, 10000);
  assert.equal(summary[0].pendingAmount, 4000);
});

test("renderWhatsAppTemplate and buildWhatsAppUrl format messages and phone numbers", () => {
  const msg = renderWhatsAppTemplate(
    "Hola {cliente}, orden {orden} de {empresa}.",
    { cliente: "Carlos", orden: "#120", empresa: "Fiber Connect" },
  );
  assert.equal(msg, "Hola Carlos, orden #120 de Fiber Connect.");
  assert.equal(
    buildWhatsAppUrl("+54 9 11 4444-5555", msg),
    `https://wa.me/5491144445555?text=${encodeURIComponent(msg)}`,
  );
  assert.equal(
    buildWhatsAppUrl("123", msg),
    `https://wa.me/?text=${encodeURIComponent(msg)}`,
  );
});

test("calculateAdjustedPrice applies percentage and rounding cleanly", () => {
  assert.equal(calculateAdjustedPrice(1000, 10, 0), 1100);
  assert.equal(calculateAdjustedPrice(1234, 10, 100), 1400);
  assert.equal(calculateAdjustedPrice(1234, -20, 500), 1000);
  assert.equal(calculateAdjustedPrice(500, -150, 100), 0);
});

test("normalizeDateKey and findScheduleOverlaps detect concurrent service visits", () => {
  assert.equal(normalizeDateKey("2026-11-26T14:00:00Z"), "2026-11-26");
  assert.equal(normalizeDateKey("   "), null);

  const base: Omit<
    ServiceOrder,
    "id" | "preferredDate" | "preferredTime" | "status"
  > = {
    orderNumber: "1",
    serviceId: "svc",
    serviceName: "Fibra",
    customerName: "Cliente",
    customerPhone: "1100000000",
    customerEmail: null,
    customerAddress: null,
    message: null,
    total: 0,
    paymentMethod: null,
    isPaid: false,
    createdAt: "2026-11-20T10:00:00Z",
    updatedAt: "2026-11-20T10:00:00Z",
  };

  const overlaps = findScheduleOverlaps([
    {
      ...base,
      id: "a",
      preferredDate: "2026-11-27",
      preferredTime: "10:00",
      status: "CONFIRMED",
    },
    {
      ...base,
      id: "b",
      preferredDate: "2026-11-27",
      preferredTime: "10:00",
      status: "PENDING",
    },
    {
      ...base,
      id: "c",
      preferredDate: "2026-11-27",
      preferredTime: "10:00",
      status: "CANCELLED",
    },
    {
      ...base,
      id: "d",
      preferredDate: "2026-11-27",
      preferredTime: "14:00",
      status: "CONFIRMED",
    },
  ]);

  assert.equal(overlaps.has("a"), true);
  assert.equal(overlaps.has("b"), true);
  assert.equal(overlaps.has("c"), false);
  assert.equal(overlaps.has("d"), false);
});

test("extractUnknownTemplateVars and parseWhatsAppSegments validate WhatsApp syntax", () => {
  assert.deepEqual(
    extractUnknownTemplateVars("Hola {cliente}, orden {orden}, {desconocida}"),
    ["desconocida"],
  );
  assert.deepEqual(
    extractUnknownTemplateVars("Hola {cliente} de {empresa} ({fecha})"),
    [],
  );
  assert.deepEqual(
    extractUnknownTemplateVars("Hola {cliente}, vence {validUntil}"),
    [],
  );
  const previewContext = buildWhatsAppPreviewContext(
    [],
    "sample",
    "Fiber Connect",
    "+54 9 11 4444-5555",
  );
  assert.equal(typeof previewContext.vars.validUntil, "string");
  assert.ok(previewContext.vars.validUntil.length > 0);

  const segments = parseWhatsAppSegments(
    "Hola *Carlos*, tu orden _#10_ ~vieja~ `ok`",
  );
  assert.deepEqual(segments, [
    { type: "text", value: "Hola " },
    { type: "bold", value: "Carlos" },
    { type: "text", value: ", tu orden " },
    { type: "italic", value: "#10" },
    { type: "text", value: " " },
    { type: "strike", value: "vieja" },
    { type: "text", value: " " },
    { type: "code", value: "ok" },
  ]);
});

test("toggleWhatsAppFormat wraps, unwraps and reports active formats without placeholder text", () => {
  const message =
    "Hola {{customerName}}, confirmamos tu pedido #{{orderNumber}} por un total de {{total}}. ¡Gracias por elegir {{brandName}}!";

  const bold = toggleWhatsAppFormat(message, 0, message.length, "*");
  assert.equal(bold.value, `*${message}*`);
  assert.equal(bold.selectionStart, 1);
  assert.equal(bold.selectionEnd, message.length + 1);
  assert.equal(
    getActiveWhatsAppFormats(
      bold.value,
      bold.selectionStart,
      bold.selectionEnd,
    )["*"],
    true,
  );

  const unbold = toggleWhatsAppFormat(
    bold.value,
    bold.selectionStart,
    bold.selectionEnd,
    "*",
  );
  assert.equal(unbold.value, message);
  assert.equal(unbold.selectionStart, 0);
  assert.equal(unbold.selectionEnd, message.length);

  const italic = toggleWhatsAppFormat(
    bold.value,
    bold.selectionStart,
    bold.selectionEnd,
    "_",
  );
  assert.equal(italic.value, `_${message}_`);
  const italicActive = getActiveWhatsAppFormats(
    italic.value,
    italic.selectionStart,
    italic.selectionEnd,
  );
  assert.equal(italicActive["*"], false);
  assert.equal(italicActive["_"], true);
  assert.equal(italicActive["~"], false);
  assert.equal(italicActive["`"], false);

  let exclusive = italic;
  for (const marker of ["~", "`", "*"] as const) {
    exclusive = toggleWhatsAppFormat(
      exclusive.value,
      exclusive.selectionStart,
      exclusive.selectionEnd,
      marker,
    );
    assert.equal(exclusive.value, `${marker}${message}${marker}`);
    const active = getActiveWhatsAppFormats(
      exclusive.value,
      exclusive.selectionStart,
      exclusive.selectionEnd,
    );
    for (const candidate of ["*", "_", "~", "`"] as const) {
      assert.equal(active[candidate], candidate === marker);
    }
  }

  const switchedWithCursor = toggleWhatsAppFormat(bold.value, 8, 8, "`");
  assert.equal(switchedWithCursor.value, `\`${message}\``);
  assert.equal(getActiveWhatsAppFormats("*_Hola_*", 4, 4)["_"], true);
  assert.equal(getActiveWhatsAppFormats("*_Hola_*", 4, 4)["*"], false);
  assert.equal(toggleWhatsAppFormat("*_Hola_*", 4, 4, "`").value, "`Hola`");
  assert.equal(toggleWhatsAppFormat("*_Hola_*", 4, 4, "*").value, "*Hola*");
  assert.equal(toggleWhatsAppFormat("*_Hola_*", 4, 4, "_").value, "Hola");

  const emptyPair = toggleWhatsAppFormat("Hola", 4, 4, "_");
  assert.equal(emptyPair.value, "Hola__");
  assert.equal(emptyPair.selectionStart, 5);
  assert.equal(emptyPair.selectionEnd, 5);
  assert.equal(emptyPair.value.includes("texto"), false);
  assert.equal(
    getActiveWhatsAppFormats(
      emptyPair.value,
      emptyPair.selectionStart,
      emptyPair.selectionEnd,
    )["_"],
    true,
  );

  const cleared = toggleWhatsAppFormat(
    emptyPair.value,
    emptyPair.selectionStart,
    emptyPair.selectionEnd,
    "_",
  );
  assert.equal(cleared.value, "Hola");
  assert.equal(cleared.selectionStart, 4);
  assert.equal(cleared.selectionEnd, 4);

  assert.equal(getActiveWhatsAppFormats("Hola *mundo*!", 8, 8)["*"], true);
  assert.equal(getActiveWhatsAppFormats("Hola *mundo*!", 4, 4)["*"], false);
  assert.equal(getActiveWhatsAppFormats("Hola *mundo*!", 12, 13)["*"], false);
});

test("formatToastText keeps notifications concise without trailing periods", () => {
  assert.equal(
    formatToastText("Configuración guardada", "Texto largo innecesario."),
    "Configuración guardada",
  );
  assert.equal(
    formatToastText("Éxito", "Producto eliminado correctamente."),
    "Producto eliminado correctamente",
  );
  assert.equal(
    formatToastText("Error", "No se pudo actualizar el stock."),
    "No se pudo actualizar el stock",
  );
});

test("hasModulePermission and getPermissionIdForHref enforce editable admin permissions", () => {
  const customAdmin = {
    ...DEFAULT_ADMIN_PERMISSIONS,
    customers_whatsapp: false,
  };

  assert.equal(
    hasModulePermission("ADMIN", "customers_whatsapp", customAdmin),
    false,
  );
  assert.equal(hasModulePermission("ADMIN", "orders", customAdmin), true);
  assert.equal(hasModulePermission("ADMIN", "users", customAdmin), false);
  assert.equal(
    hasModulePermission("SUPER_ADMIN", "customers_whatsapp", customAdmin),
    true,
  );
  assert.equal(hasModulePermission("SUPER_ADMIN", "users", customAdmin), true);

  assert.equal(
    getPermissionIdForHref("/dashboard/whatsapp"),
    "customers_whatsapp",
  );
  assert.equal(
    getPermissionIdForHref("/dashboard/customers"),
    "customers_whatsapp",
  );
  assert.equal(getPermissionIdForHref("/dashboard/schedule"), "schedule");

  const fieldPreset = ROLE_PERMISSION_PRESETS.find((p) => p.id === "field");
  assert.ok(fieldPreset);
  assert.equal(fieldPreset.permissions.customers_whatsapp, false);
  assert.equal(fieldPreset.permissions.schedule, true);
});

test("validateProductFormField, isValidEmail, isValidCellphone and buildNextQuoteNumber validate cleanly", () => {
  assert.equal(
    validateProductFormField("name", ""),
    "Este campo es obligatorio",
  );
  assert.equal(
    validateProductFormField("description", ""),
    "Este campo es obligatorio",
  );
  assert.equal(
    validateProductFormField("price", ""),
    "Este campo es obligatorio",
  );
  assert.equal(
    validateProductFormField("stock", ""),
    "Este campo es obligatorio",
  );
  assert.equal(validateProductFormField("price", "0"), "");
  assert.equal(
    validateProductFormField("price", "-10"),
    "El precio no puede ser negativo",
  );
  assert.equal(validateProductFormField("price", "1500"), "");
  assert.equal(
    validateProductFormField("stock", "-1"),
    "El stock no puede ser negativo",
  );
  assert.equal(
    validateProductFormField("stock", "1.5"),
    "Ingresá un número entero válido",
  );
  assert.equal(validateProductFormField("stock", "0"), "");
  assert.equal(
    validateProductFormField("name", "A"),
    "Debe tener al menos 2 caracteres",
  );

  assert.equal(isValidEmail("admin@fiberconnect.com.ar"), true);
  assert.equal(isValidEmail("invalido"), false);
  assert.equal(isValidCellphone("11 5555-1234"), true);
  assert.equal(isValidCellphone("123"), false);

  const code = buildNextQuoteNumber([]);
  assert.match(code, /^FC-\d{6}$/);
  assert.equal(code.startsWith("PRES-"), false);
});

test("Spanish calendar formatting capitalizes only first letter and builds 12-month year grid", () => {
  assert.equal(capitalizeFirst("octubre de 2026"), "Octubre de 2026");
  assert.equal(capitalizeFirst(""), "");

  const octLabel = formatSpanishMonthYear(new Date(2026, 9, 15));
  assert.equal(octLabel, "Octubre de 2026");
  assert.equal(octLabel.includes(" De "), false);

  const dayLabel = formatSpanishDate(new Date(2026, 9, 29), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  assert.equal(dayLabel.charAt(0), dayLabel.charAt(0).toUpperCase());
  assert.equal(dayLabel.includes(" De "), false);

  const months2026 = getYearMonths(2026);
  assert.equal(months2026.length, 12);
  assert.equal(months2026[0].name, "Enero");
  assert.equal(months2026[9].name, "Octubre");
  assert.equal(months2026[11].name, "Diciembre");
  assert.equal(months2026[1].cells.filter((c) => c.inMonth).length, 28);

  const months2024 = getYearMonths(2024);
  assert.equal(months2024[1].cells.filter((c) => c.inMonth).length, 29);
});

test("validateLoginField and parseOtpDigits validate login credentials and OTP paste", () => {
  assert.equal(validateLoginField("email", ""), "Este campo es obligatorio");
  assert.equal(
    validateLoginField("email", "no-es-email"),
    "Ingresá un correo electrónico válido",
  );
  assert.equal(validateLoginField("email", "admin@fiberconnect.com.ar"), "");
  assert.equal(validateLoginField("email", "admin@example.com"), "");
  assert.equal(validateLoginField("email", "admin@gmail.com"), "");
  assert.equal(isGmailAddress("Usuario@GMAIL.COM"), true);
  assert.equal(isGmailAddress("usuario@fakegmail.com"), false);
  assert.equal(validateLoginField("password", ""), "Este campo es obligatorio");
  assert.equal(validateLoginField("password", "secret123"), "");

  assert.deepEqual(parseOtpDigits("12-34 5678"), [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
  ]);
  assert.deepEqual(parseOtpDigits("48"), ["4", "8", "", "", "", ""]);
});

test("formatToastText strips redundant trailing punctuation and generic titles", () => {
  assert.equal(
    formatToastText("Éxito", "Producto creado correctamente."),
    "Producto creado correctamente",
  );
  assert.equal(
    formatToastText("Error", "No se pudo guardar."),
    "No se pudo guardar",
  );
  assert.equal(
    formatToastText("Pago actualizado.", "Marcado como pagado"),
    "Pago actualizado",
  );
  assert.equal(
    formatToastText(undefined, "Aviso importante."),
    "Aviso importante",
  );
});
