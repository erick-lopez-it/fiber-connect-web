import assert from "node:assert/strict";
import { test } from "node:test";
import { parseChanges } from "../../features/audit/audit.utils";
import {
  orderTrackResponseSchema,
  productOrderFormSchema,
} from "../../features/orders/orders.schemas";

test("exige datos básicos de contacto y método de pago en checkout de productos", () => {
  const result = productOrderFormSchema.safeParse({});
  assert.equal(result.success, false);
  if (result.success) return;
  assert.ok(
    result.error.issues.some((issue) => issue.path[0] === "customerPhone"),
  );
  assert.ok(
    result.error.issues.some((issue) => issue.path[0] === "customerAddress"),
  );
  assert.ok(
    result.error.issues.some((issue) => issue.path[0] === "paymentMethod"),
  );
});

test("parseChanges acepta tanto objetos jsonb de PostgreSQL como cadenas JSON", () => {
  assert.deepEqual(parseChanges({ stock: 12 }), { stock: 12 });
  assert.deepEqual(parseChanges('{"status":"APPROVED"}'), {
    status: "APPROVED",
  });
  assert.equal(parseChanges("not-json"), null);
  assert.equal(parseChanges(null), null);
});

test("orderTrackResponseSchema validates tracked product and service orders", () => {
  const valid = orderTrackResponseSchema.safeParse({
    orderNumber: "FC-1020",
    type: "PRODUCT",
    status: "CONFIRMED",
    isPaid: true,
    total: 15000,
    items: [
      {
        productName: "Router AX3000",
        quantity: 1,
        subtotal: 15000,
      },
    ],
    createdAt: "2026-12-08T12:00:00.000Z",
  });
  assert.equal(valid.success, true);

  const invalid = orderTrackResponseSchema.safeParse({
    orderNumber: "",
    type: "UNKNOWN",
  });
  assert.equal(invalid.success, false);
});
