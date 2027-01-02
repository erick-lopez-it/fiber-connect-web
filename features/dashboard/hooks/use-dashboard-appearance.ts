"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiPatch } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";

export type DashboardAccent =
  "steel" | "sage" | "sand" | "lavender" | "terracotta";
export type DashboardAccentMode = "single" | "dual";
export type DashboardDensity = "comfortable" | "compact";

export interface DashboardAppearance {
  accent: DashboardAccent;
  accentMode: DashboardAccentMode;
  density: DashboardDensity;
  reducedMotion: boolean;
}

export interface DashboardAppearanceUpdateResult {
  ok: boolean;
  error?: string;
}

export const APPEARANCE_STORAGE_KEY = "fc_dashboard_appearance_v1";
const APPEARANCE_EVENT = "fc-appearance-change";

export const DEFAULT_APPEARANCE: DashboardAppearance = {
  accent: "steel",
  accentMode: "dual",
  density: "comfortable",
  reducedMotion: false,
};

export const ACCENT_PRESETS: ReadonlyArray<{
  id: DashboardAccent;
  singleLabel: string;
  label: string;
  lightSwatch: string;
  lightAccent: string;
  lightAccent2: string;
  darkSwatch: string;
  darkSurface: string;
  darkAccent: string;
  darkAccent2: string;
}> = [
  {
    id: "steel",
    singleLabel: "Acero",
    label: "Acero & Lima",
    lightSwatch: "#d8e7fb",
    lightAccent: "#9ec4f8",
    lightAccent2: "#d2ec6e",
    darkSwatch: "#94c1f4",
    darkSurface: "#26344a",
    darkAccent: "#94c1f4",
    darkAccent2: "#c9e85e",
  },
  {
    id: "sage",
    singleLabel: "Lima",
    label: "Lima & Cielo",
    lightSwatch: "#eef9be",
    lightAccent: "#d8f264",
    lightAccent2: "#a9cdf8",
    darkSwatch: "#d8f264",
    darkSurface: "#2d3415",
    darkAccent: "#d8f264",
    darkAccent2: "#94c1f4",
  },
  {
    id: "sand",
    singleLabel: "Arena",
    label: "Arena & Cobalto",
    lightSwatch: "#f4e6bf",
    lightAccent: "#e0c574",
    lightAccent2: "#8fb8f4",
    darkSwatch: "#e0c574",
    darkSurface: "#38301c",
    darkAccent: "#e0c574",
    darkAccent2: "#89b4f2",
  },
  {
    id: "lavender",
    singleLabel: "Lavanda",
    label: "Lavanda & Menta",
    lightSwatch: "#e4dffb",
    lightAccent: "#b4a9f0",
    lightAccent2: "#86d4b4",
    darkSwatch: "#b4a9f0",
    darkSurface: "#2d2842",
    darkAccent: "#b4a9f0",
    darkAccent2: "#7eccac",
  },
  {
    id: "terracotta",
    singleLabel: "Terracota",
    label: "Terracota & Cielo",
    lightSwatch: "#f6decb",
    lightAccent: "#e4a782",
    lightAccent2: "#98c0f4",
    darkSwatch: "#e4a782",
    darkSurface: "#3c2920",
    darkAccent: "#e4a782",
    darkAccent2: "#90baf0",
  },
];

export function readDashboardAppearance(): DashboardAppearance {
  if (typeof window === "undefined") return DEFAULT_APPEARANCE;
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<DashboardAppearance>;
    return { ...DEFAULT_APPEARANCE, ...parsed };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveDashboardAppearance(next: DashboardAppearance): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(APPEARANCE_EVENT));
  } catch {}
}

export function useDashboardAppearance() {
  const auth = useOptionalSession();
  const [appearance, setAppearance] = useState<DashboardAppearance>(
    readDashboardAppearance,
  );
  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;

  useEffect(() => {
    if (
      auth?.user &&
      (auth.user.dashboardAccent ||
        auth.user.dashboardDensity ||
        auth.user.reducedMotion !== undefined)
    ) {
      const synced: DashboardAppearance = {
        accent: auth.user.dashboardAccent ?? DEFAULT_APPEARANCE.accent,
        accentMode: appearanceRef.current.accentMode,
        density: auth.user.dashboardDensity ?? DEFAULT_APPEARANCE.density,
        reducedMotion:
          auth.user.reducedMotion ?? DEFAULT_APPEARANCE.reducedMotion,
      };
      saveDashboardAppearance(synced);
      setAppearance(synced);
    }
  }, [auth?.user]);

  useEffect(() => {
    const sync = () => setAppearance(readDashboardAppearance());
    window.addEventListener(APPEARANCE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(APPEARANCE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateAppearance = useCallback(
    async (
      patch: Partial<DashboardAppearance>,
    ): Promise<DashboardAppearanceUpdateResult> => {
      const previous = appearanceRef.current;
      const next = { ...previous, ...patch };
      setAppearance(next);
      saveDashboardAppearance(next);
      const hasBackendPatch =
        patch.accent !== undefined ||
        patch.density !== undefined ||
        patch.reducedMotion !== undefined;
      if (!auth?.isAuthenticated || !hasBackendPatch) return { ok: true };

      try {
        await apiPatch(API_CONFIG.ENDPOINTS.AUTH.PROFILE, {
          ...(patch.accent !== undefined
            ? { dashboardAccent: patch.accent }
            : {}),
          ...(patch.density !== undefined
            ? { dashboardDensity: patch.density }
            : {}),
          ...(patch.reducedMotion !== undefined
            ? { reducedMotion: patch.reducedMotion }
            : {}),
        });
        return { ok: true };
      } catch (err) {
        setAppearance(previous);
        saveDashboardAppearance(previous);
        return {
          ok: false,
          error: getErrorMessage(err, "No se pudo guardar la apariencia"),
        };
      }
    },
    [auth?.isAuthenticated],
  );

  return {
    appearance,
    updateAppearance,
  };
}
