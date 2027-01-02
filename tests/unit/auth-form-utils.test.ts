import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyOtpPaste,
  classifyAuthError,
  computeOtpSlotStates,
  hasUnsafePathChars,
  maskEmail,
  resolveNextPath,
  sanitizeOtpCode,
} from "../../features/auth/components/auth-form.utils";

test("resolveNextPath restringe destinos al dashboard en modo solo panel y permite rutas públicas si está desactivado", () => {
  assert.equal(resolveNextPath("/dashboard"), "/dashboard");
  assert.equal(
    resolveNextPath("/dashboard/orders?page=2&status=PENDING"),
    "/dashboard/orders?page=2&status=PENDING",
  );
  assert.equal(
    resolveNextPath("/dashboard?tab=summary"),
    "/dashboard?tab=summary",
  );
  assert.equal(resolveNextPath("/productos"), "/dashboard");
  assert.equal(resolveNextPath("/"), "/dashboard");
  assert.equal(resolveNextPath("/api/health"), "/dashboard");
  assert.equal(resolveNextPath("/dashboardevil"), "/dashboard");
  assert.equal(
    resolveNextPath("/productos", "/dashboard", false),
    "/productos",
  );
  assert.equal(resolveNextPath("/", "/dashboard", false), "/");
});

test("resolveNextPath bloquea open redirects, backslashes, caracteres de control y bucles de login", () => {
  assert.equal(resolveNextPath(null), "/dashboard");
  assert.equal(resolveNextPath(""), "/dashboard");
  assert.equal(resolveNextPath("dashboard"), "/dashboard");
  assert.equal(resolveNextPath("https://evil.com/dashboard"), "/dashboard");
  assert.equal(resolveNextPath("//evil.com"), "/dashboard");
  assert.equal(resolveNextPath("///evil.com/dashboard"), "/dashboard");
  assert.equal(resolveNextPath("/\\evil.com"), "/dashboard");
  assert.equal(resolveNextPath("/dashboard\\evil"), "/dashboard");
  assert.equal(resolveNextPath("/dashboard\r\nSet-Cookie: a=1"), "/dashboard");
  assert.equal(resolveNextPath("/dashboard\u0000"), "/dashboard");
  assert.equal(resolveNextPath("/dashboard\u007f"), "/dashboard");
  assert.equal(resolveNextPath("/login"), "/dashboard");
  assert.equal(resolveNextPath("/login?next=/dashboard"), "/dashboard");
  assert.equal(resolveNextPath("/login/reset"), "/dashboard");
});

test("hasUnsafePathChars detecta caracteres de control y barras invertidas", () => {
  assert.equal(hasUnsafePathChars("/dashboard/orders"), false);
  assert.equal(hasUnsafePathChars("/\\evil.com"), true);
  assert.equal(hasUnsafePathChars("/dashboard\n"), true);
  assert.equal(hasUnsafePathChars("/dashboard\x7f"), true);
});

test("classifyAuthError distingue fallos de red de errores de autenticación", () => {
  assert.deepEqual(classifyAuthError("Sin conexión con el servidor..."), {
    message: "Sin conexión con el servidor",
    kind: "network",
  });
  assert.deepEqual(classifyAuthError("Credenciales inválidas."), {
    message: "Credenciales inválidas",
    kind: "auth",
  });
  assert.deepEqual(classifyAuthError("   "), {
    message: "No se pudo completar la operación",
    kind: "auth",
  });
});

test("sanitizeOtpCode filtra caracteres no numéricos y recorta a 6 dígitos", () => {
  assert.equal(sanitizeOtpCode("12-34 5678"), "123456");
  assert.equal(sanitizeOtpCode("abc"), "");
  assert.equal(sanitizeOtpCode("042"), "042");
});

test("applyOtpPaste reemplaza o inserta dígitos según la selección", () => {
  assert.equal(applyOtpPaste("", 0, 0, "12-34 56"), "123456");
  assert.equal(applyOtpPaste("999999", 0, 6, "123456"), "123456");
  assert.equal(applyOtpPaste("120000", 0, 0, "987654"), "987654");
  assert.equal(applyOtpPaste("12", 2, 2, "34"), "1234");
  assert.equal(applyOtpPaste("1234", 1, 2, "9"), "1934");
  assert.equal(applyOtpPaste("1234", 2, 2, "abc"), "1234");
});

test("computeOtpSlotStates calcula foco, caret y selección de rango correctamente", () => {
  const unfocused = computeOtpSlotStates("12", [2, 2], false);
  assert.equal(
    unfocused.every((s) => !s.isActive && !s.showCaret),
    true,
  );
  assert.equal(unfocused[0].char, "1");
  assert.equal(unfocused[1].char, "2");
  assert.equal(unfocused[2].char, "");

  const emptyFocused = computeOtpSlotStates("", [0, 0], true);
  assert.equal(emptyFocused[0].isActive, true);
  assert.equal(emptyFocused[0].showCaret, true);
  assert.equal(emptyFocused[1].isActive, false);

  const partial = computeOtpSlotStates("12", [2, 2], true);
  assert.equal(partial[2].isActive, true);
  assert.equal(partial[2].showCaret, true);
  assert.equal(partial[0].isFilled, true);
  assert.equal(partial[1].isFilled, true);

  const full = computeOtpSlotStates("123456", [6, 6], true);
  assert.equal(full[5].isActive, true);
  assert.equal(full[5].showCaret, false);

  const rangeSelected = computeOtpSlotStates("123456", [0, 6], true);
  assert.equal(
    rangeSelected.every((s) => s.isSelected && !s.isActive),
    true,
  );
});

test("maskEmail censura el correo preservando el formato general", () => {
  assert.equal(maskEmail("admin@local.test"), "ad***@l***.test");
  assert.equal(maskEmail("admin@fiberconnect.com.ar"), "ad***@f***.com.ar");
  assert.equal(maskEmail("ana@me.io"), "a**@m*.io");
  assert.equal(maskEmail("ab@x.co"), "a*@*.co");
  assert.equal(maskEmail("a@b.co"), "*@*.co");
  assert.equal(maskEmail("user@localhost"), "us***@l***");
  assert.equal(maskEmail("  admin@local.test  "), "ad***@l***.test");
  assert.equal(maskEmail(""), "");
  assert.equal(maskEmail("   "), "");
  assert.equal(maskEmail("invalido"), "i***");
  assert.equal(maskEmail("sin-dominio@"), "s***");
});
