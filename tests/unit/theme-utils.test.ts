import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeNextTogglePreference,
  parseStoredThemePreference,
  resolveColorSchemeMetaContent,
  resolveTheme,
} from "../../shared/hooks/theme.utils";

test("parseStoredThemePreference acepta solo light/dark y cae a system", () => {
  assert.equal(parseStoredThemePreference("light"), "light");
  assert.equal(parseStoredThemePreference("dark"), "dark");
  assert.equal(parseStoredThemePreference("system"), "system");
  assert.equal(parseStoredThemePreference(""), "system");
  assert.equal(parseStoredThemePreference("auto"), "system");
  assert.equal(parseStoredThemePreference(null), "system");
  assert.equal(parseStoredThemePreference(undefined), "system");
});

test("resolveTheme resuelve system según preferencia del SO y respeta overrides", () => {
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("light", false), "light");
  assert.equal(resolveTheme("dark", true), "dark");
  assert.equal(resolveTheme("dark", false), "dark");
});

test("computeNextTogglePreference guarda override o limpia a system al volver al SO", () => {
  assert.equal(computeNextTogglePreference("dark", true), "light");
  assert.equal(computeNextTogglePreference("light", true), "system");
  assert.equal(computeNextTogglePreference("light", false), "dark");
  assert.equal(computeNextTogglePreference("dark", false), "system");
});

test("resolveColorSchemeMetaContent devuelve light dark para system", () => {
  assert.equal(resolveColorSchemeMetaContent("system"), "light dark");
  assert.equal(resolveColorSchemeMetaContent("light"), "light");
  assert.equal(resolveColorSchemeMetaContent("dark"), "dark");
});
