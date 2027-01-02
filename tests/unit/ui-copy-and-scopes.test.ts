import assert from "node:assert/strict";
import { test } from "node:test";
import { formatHeroDate } from "../../features/dashboard/components/dashboard-hero-bento";
import {
  ALLOWED_API_KEY_SCOPES,
  API_KEY_SCOPE_GROUPS,
  formatApiKeyScopeLabel,
} from "../../features/profile/profile.constants";

test("API_KEY_SCOPE_GROUPS cubre cada permiso no wildcard exactamente una vez", () => {
  const expected = ALLOWED_API_KEY_SCOPES.filter((s) => s !== "*").sort();
  const grouped = API_KEY_SCOPE_GROUPS.flatMap((group) => [
    ...(group.read ? [group.read] : []),
    ...(group.write ? [group.write] : []),
  ]).sort();

  assert.deepEqual(grouped, expected);
});

test("formatApiKeyScopeLabel formatea permisos en español legible", () => {
  assert.equal(formatApiKeyScopeLabel("*"), "Acceso total");
  assert.equal(formatApiKeyScopeLabel("products:read"), "Productos · Lectura");
  assert.equal(formatApiKeyScopeLabel("orders:write"), "Órdenes · Escritura");
  assert.equal(
    formatApiKeyScopeLabel("custom_fields:write"),
    "Campos personalizados · Escritura",
  );
  assert.equal(formatApiKeyScopeLabel("unknown:scope"), "unknown:scope");
});

test("formatHeroDate formatea día y mes en es-AR capitalizado", () => {
  assert.equal(
    formatHeroDate(new Date(2026, 11, 26, 12, 0, 0)),
    "Sábado 26 de diciembre",
  );
});
