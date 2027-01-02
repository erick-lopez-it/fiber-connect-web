"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  computeNextTogglePreference,
  parseStoredThemePreference,
  type ResolvedTheme,
  resolveColorSchemeMetaContent,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "./theme.utils";

interface ThemeSnapshot {
  theme: ResolvedTheme;
  preference: ThemePreference;
  systemTheme: ResolvedTheme;
  mounted: boolean;
}

const SERVER_SNAPSHOT: ThemeSnapshot = {
  theme: "light",
  preference: "system",
  systemTheme: "light",
  mounted: false,
};

const listeners = new Set<() => void>();
let cachedSnapshot: ThemeSnapshot = SERVER_SNAPSHOT;
let initialized = false;
let cleanupExternalListeners: (() => void) | null = null;

function readSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    return parseStoredThemePreference(
      window.localStorage.getItem(THEME_STORAGE_KEY),
    );
  } catch {
    return "system";
  }
}

function writeStoredPreference(preference: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    if (preference === "system") {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    }
  } catch {}
}

function applyThemeToDocument(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  const resolved = resolveTheme(preference, systemPrefersDark);
  if (typeof document === "undefined") return resolved;

  const html = document.documentElement;
  html.classList.toggle("dark", resolved === "dark");
  html.dataset.theme = resolved;
  html.dataset.themePreference = preference;

  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (!meta && document.head) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  if (meta) {
    meta.content = resolveColorSchemeMetaContent(preference);
  }

  return resolved;
}

function updateSnapshot(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): void {
  const systemTheme: ResolvedTheme = systemPrefersDark ? "dark" : "light";
  const theme = resolveTheme(preference, systemPrefersDark);

  applyThemeToDocument(preference, systemPrefersDark);

  if (
    cachedSnapshot.mounted &&
    cachedSnapshot.theme === theme &&
    cachedSnapshot.preference === preference &&
    cachedSnapshot.systemTheme === systemTheme
  ) {
    return;
  }

  cachedSnapshot = {
    theme,
    preference,
    systemTheme,
    mounted: true,
  };
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function ensureClientSnapshot(): ThemeSnapshot {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  if (!initialized) {
    initialized = true;
    const preference = readStoredPreference();
    const systemPrefersDark = readSystemPrefersDark();
    updateSnapshot(preference, systemPrefersDark);
  }
  return cachedSnapshot;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window !== "undefined" && !cleanupExternalListeners) {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const handleSystemChange = (event: MediaQueryListEvent) => {
      const preference = readStoredPreference();
      updateSnapshot(preference, event.matches);
      notifyListeners();
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      const preference = readStoredPreference();
      const systemPrefersDark = mediaQuery.matches;
      updateSnapshot(preference, systemPrefersDark);
      notifyListeners();
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorageChange);

    cleanupExternalListeners = () => {
      mediaQuery.removeEventListener("change", handleSystemChange);
      window.removeEventListener("storage", handleStorageChange);
      cleanupExternalListeners = null;
    };
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && cleanupExternalListeners) {
      cleanupExternalListeners();
    }
  };
}

function getClientSnapshot(): ThemeSnapshot {
  return ensureClientSnapshot();
}

function getServerSnapshot(): ThemeSnapshot {
  return SERVER_SNAPSHOT;
}

export function setThemePreference(next: ThemePreference): void {
  writeStoredPreference(next);
  const systemPrefersDark = readSystemPrefersDark();
  initialized = true;
  updateSnapshot(next, systemPrefersDark);
  notifyListeners();
}

export function toggleThemePreference(): void {
  const current = ensureClientSnapshot();
  const systemPrefersDark = readSystemPrefersDark();
  const next = computeNextTogglePreference(current.theme, systemPrefersDark);
  setThemePreference(next);
}

export function useTheme() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    const current = ensureClientSnapshot();
    applyThemeToDocument(current.preference, current.systemTheme === "dark");
  }, []);

  return {
    theme: snapshot.theme,
    preference: snapshot.preference,
    systemTheme: snapshot.systemTheme,
    toggleTheme: toggleThemePreference,
    setThemePreference,
    mounted: snapshot.mounted,
  };
}
