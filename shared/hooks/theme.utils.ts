export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "fc-theme";

export function parseStoredThemePreference(
  raw: string | null | undefined,
): ThemePreference {
  if (raw === "light" || raw === "dark") return raw;
  return "system";
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}

export function computeNextTogglePreference(
  currentResolved: ResolvedTheme,
  systemPrefersDark: boolean,
): ThemePreference {
  const target: ResolvedTheme = currentResolved === "dark" ? "light" : "dark";
  const systemTheme: ResolvedTheme = systemPrefersDark ? "dark" : "light";
  return target === systemTheme ? "system" : target;
}

export function resolveColorSchemeMetaContent(
  preference: ThemePreference,
): "light dark" | "light" | "dark" {
  return preference === "system" ? "light dark" : preference;
}
