import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatCurrency,
  formatPrice,
  getInitials,
} from "../../shared/utils/formatters";

test("getInitials genera iniciales desde nombre completo, nombre único, email o fallback", () => {
  assert.equal(getInitials("Juan Pérez"), "JP");
  assert.equal(getInitials("  ana   maría  gómez "), "AM");
  assert.equal(getInitials("Admin"), "AD");
  assert.equal(getInitials("a"), "A");
  assert.equal(getInitials("", "soporte@fiberconnect.com.ar"), "SO");
  assert.equal(getInitials(null, "  x@fiberconnect.com.ar "), "X@");
  assert.equal(getInitials(undefined, undefined), "FC");
  assert.equal(getInitials("   ", "   ", "U"), "U");
});

test("formatPrice y formatCurrency formatean importes en es-AR", () => {
  assert.equal(formatPrice(0), "0");
  assert.equal(formatPrice(85000), (85000).toLocaleString("es-AR"));
  assert.match(formatCurrency(1500), /1\.?500/);
});
