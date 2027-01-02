import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeCartLines } from "../../features/cart/stores/cart.store";

test("recupera únicamente IDs y cantidades válidas", () => {
  const lines = sanitizeCartLines([
    { productId: "router-1", quantity: 2, price: 50 },
    { productId: "router-1", quantity: 3 },
    { productId: "router-2", quantity: 1000 },
    { productId: "router-3", quantity: 0 },
  ]);

  assert.deepEqual(lines, [{ productId: "router-1", quantity: 2 }]);
});
