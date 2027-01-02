"use client";

import { FiCheck, FiDroplet, FiSun } from "react-icons/fi";
import {
  ACCENT_PRESETS,
  type DashboardAppearance,
  useDashboardAppearance,
} from "@/features/dashboard/hooks/use-dashboard-appearance";
import { useTheme } from "@/shared/hooks/use-theme";
import { triggerThemeTransition } from "@/shared/utils/theme-transition";

export interface SettingsAppearanceTabProps {
  onSuccess: (title: string) => void;
  onError: (title: string, message: string) => void;
}

export function SettingsAppearanceTab({
  onSuccess,
  onError,
}: SettingsAppearanceTabProps) {
  const { theme, preference, systemTheme, setThemePreference, mounted } =
    useTheme();
  const { appearance, updateAppearance } = useDashboardAppearance();

  const isDark = mounted && theme === "dark";
  const activePreference = mounted ? preference : "system";
  const activeAccent =
    ACCENT_PRESETS.find((p) => p.id === appearance.accent) ?? ACCENT_PRESETS[0];
  const isSingleMode = appearance.accentMode === "single";
  const previewLightBar2 = isSingleMode
    ? "#ffffff2e"
    : activeAccent.lightAccent2;
  const previewDarkBar2 = isSingleMode ? "#ffffff2e" : activeAccent.darkAccent2;

  const persistAppearance = async (
    patch: Partial<DashboardAppearance>,
    successMessage?: string,
  ) => {
    const result = await updateAppearance(patch);
    if (!result.ok) {
      onError(
        "Error al guardar",
        result.error ?? "No se pudo guardar la apariencia",
      );
      return;
    }
    if (successMessage) onSuccess(successMessage);
  };

  return (
    <div className="space-y-3">
      <section data-card className="t-card rounded-[22px] p-4 md:p-5 space-y-5">
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiSun className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
                Tema visual
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Usá el tema de tu equipo o elegí uno fijo
              </p>
            </div>
          </div>
          <span className="t-pill t-pill-neutral shrink-0">
            {activePreference === "system"
              ? "Sistema"
              : activePreference === "dark"
                ? "Oscuro"
                : "Claro"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <button
            type="button"
            aria-pressed={activePreference === "system"}
            onClick={(e) => {
              if (preference === "system") return;
              if (systemTheme !== theme) {
                triggerThemeTransition(e, () => setThemePreference("system"));
              } else {
                setThemePreference("system");
              }
            }}
            className={`text-left rounded-2xl p-4 transition-all cursor-pointer bg-(--t-card-2) text-(--t-text) ${
              activePreference === "system"
                ? "shadow-[inset_0_0_0_2px_var(--t-primary)]"
                : "shadow-[inset_0_0_0_1px_var(--t-line-2)] opacity-80 hover:opacity-100"
            }`}
          >
            <div className="relative h-24 mb-3 rounded-xl overflow-hidden grid grid-cols-2">
              <div className="bg-[#222224] p-1.5 flex gap-1.5">
                <div className="w-3.5 py-1 flex flex-col gap-1 items-center">
                  <span
                    className="rounded-full size-2.5"
                    style={{ backgroundColor: activeAccent.lightAccent }}
                  />
                  <span className="w-2.5 h-1.5 rounded-full bg-[#ffffff]" />
                </div>
                <div className="flex-1 rounded-lg bg-[#dfdfe1] p-1.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="size-2.5 rounded-full bg-[#ffffff]" />
                    <span className="h-2 w-6 rounded-full bg-[#ffffff]" />
                  </div>
                  <div className="flex-1 grid grid-cols-2 gap-1">
                    <div className="rounded-md bg-[#ffffff]" />
                    <div className="rounded-md bg-[#222224] p-1 flex flex-col justify-between">
                      <span
                        className="h-1 w-3 rounded-full"
                        style={{ backgroundColor: activeAccent.lightAccent }}
                      />
                      <span
                        className="h-1 w-full rounded-full"
                        style={{ backgroundColor: previewLightBar2 }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-[#0a0a0b] p-1.5 flex gap-1.5">
                <div className="w-3.5 py-1 flex flex-col gap-1 items-center">
                  <span
                    className="rounded-full size-2.5"
                    style={{ backgroundColor: activeAccent.darkAccent }}
                  />
                  <span className="w-2.5 h-1.5 rounded-full bg-[#ffffff]" />
                </div>
                <div className="flex-1 rounded-lg bg-[#171719] p-1.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="size-2.5 rounded-full bg-[#232326]" />
                    <span className="h-2 w-6 rounded-full bg-[#232326]" />
                  </div>
                  <div className="flex-1 grid grid-cols-2 gap-1">
                    <div className="rounded-md bg-[#232326]" />
                    <div className="rounded-md bg-[#0a0a0b] shadow-[inset_0_0_0_1px_#ffffff17] p-1 flex flex-col justify-between">
                      <span
                        className="h-1 w-3 rounded-full"
                        style={{ backgroundColor: activeAccent.darkAccent }}
                      />
                      <span
                        className="h-1 w-full rounded-full"
                        style={{ backgroundColor: previewDarkBar2 }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[14px] font-semibold">Sistema</span>
                {mounted && (
                  <span className="block text-[11px] text-(--t-muted)">
                    Detectado: {systemTheme === "dark" ? "Oscuro" : "Claro"}
                  </span>
                )}
              </div>
              {activePreference === "system" && (
                <span className="t-pill bg-(--t-primary) text-(--t-on-primary) text-[11px] shrink-0">
                  Activo
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            aria-pressed={activePreference === "light"}
            onClick={(e) => {
              if (preference === "light") return;
              if (theme !== "light") {
                triggerThemeTransition(e, () => setThemePreference("light"));
              } else {
                setThemePreference("light");
              }
            }}
            className={`text-left rounded-2xl p-4 transition-all cursor-pointer bg-[#dfdfe1] text-[#1d1d1f] ${
              activePreference === "light"
                ? "shadow-[inset_0_0_0_2px_var(--t-primary)]"
                : "shadow-[inset_0_0_0_1px_var(--t-line-2)] opacity-80 hover:opacity-100"
            }`}
          >
            <div className="flex gap-1.5 h-24 mb-3 rounded-xl bg-[#222224] p-1.5">
              <div className="w-6 py-1 flex flex-col gap-1.5 items-center">
                <span
                  className="rounded-full size-3.5"
                  style={{ backgroundColor: activeAccent.lightAccent }}
                />
                <span className="w-4 h-2 rounded-full bg-[#ffffff]" />
                <span className="w-3.5 h-1.5 rounded-full bg-[#ffffff33]" />
              </div>
              <div className="flex-1 rounded-lg bg-[#dfdfe1] p-1.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <span className="size-3 rounded-full bg-[#ffffff]" />
                    <span className="h-1.5 w-8 rounded-full bg-[#1d1d1f33]" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-3 w-8 rounded-full bg-[#ffffff]" />
                    <span className="size-3 rounded-full bg-[#ffffff]" />
                  </div>
                </div>
                <div className="flex-1 grid grid-cols-3 gap-1.5">
                  <div className="col-span-2 rounded-lg bg-[#ffffff] p-1.5 flex flex-col justify-between">
                    <span className="h-1.5 w-10 rounded-full bg-[#1d1d1f26]" />
                    <span className="h-2 w-14 rounded-full bg-[#1d1d1f]" />
                  </div>
                  <div className="rounded-lg bg-[#222224] p-1.5 flex flex-col justify-between">
                    <span
                      className="h-1.5 w-4 rounded-full"
                      style={{ backgroundColor: activeAccent.lightAccent }}
                    />
                    <span
                      className="h-1.5 w-full rounded-full"
                      style={{ backgroundColor: previewLightBar2 }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold">Modo claro</span>
              {activePreference === "light" && (
                <span className="t-pill bg-[#1d1d1f] text-[#ffffff] text-[11px] shrink-0">
                  Activo
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            aria-pressed={activePreference === "dark"}
            onClick={(e) => {
              if (preference === "dark") return;
              if (theme !== "dark") {
                triggerThemeTransition(e, () => setThemePreference("dark"));
              } else {
                setThemePreference("dark");
              }
            }}
            className={`text-left rounded-2xl p-4 transition-all cursor-pointer bg-[#171719] text-[#f2f2f3] ${
              activePreference === "dark"
                ? "shadow-[inset_0_0_0_2px_var(--t-primary)]"
                : "shadow-[inset_0_0_0_1px_var(--t-line-2)] opacity-80 hover:opacity-100"
            }`}
          >
            <div className="flex gap-1.5 h-24 mb-3 rounded-xl bg-[#0a0a0b] p-1.5">
              <div className="w-6 py-1 flex flex-col gap-1.5 items-center">
                <span
                  className="rounded-full size-3.5"
                  style={{ backgroundColor: activeAccent.darkAccent }}
                />
                <span className="w-4 h-2 rounded-full bg-[#ffffff]" />
                <span className="w-3.5 h-1.5 rounded-full bg-[#ffffff2e]" />
              </div>
              <div className="flex-1 rounded-lg bg-[#171719] p-1.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <span className="size-3 rounded-full bg-[#232326]" />
                    <span className="h-1.5 w-8 rounded-full bg-[#ffffff33]" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-3 w-8 rounded-full bg-[#232326]" />
                    <span className="size-3 rounded-full bg-[#232326]" />
                  </div>
                </div>
                <div className="flex-1 grid grid-cols-3 gap-1.5">
                  <div className="col-span-2 rounded-lg bg-[#232326] p-1.5 flex flex-col justify-between">
                    <span className="h-1.5 w-10 rounded-full bg-[#ffffff2e]" />
                    <span className="h-2 w-14 rounded-full bg-[#f2f2f3]" />
                  </div>
                  <div className="rounded-lg bg-[#0a0a0b] shadow-[inset_0_0_0_1px_#ffffff17] p-1.5 flex flex-col justify-between">
                    <span
                      className="h-1.5 w-4 rounded-full"
                      style={{ backgroundColor: activeAccent.darkAccent }}
                    />
                    <span
                      className="h-1.5 w-full rounded-full"
                      style={{ backgroundColor: previewDarkBar2 }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold">Modo oscuro</span>
              {activePreference === "dark" && (
                <span
                  className="t-pill text-[11px] shrink-0"
                  style={{
                    backgroundColor: activeAccent.darkAccent,
                    color: "#171719",
                  }}
                >
                  Activo
                </span>
              )}
            </div>
          </button>
        </div>
      </section>

      <section data-card className="t-card rounded-[22px] p-4 md:p-5 space-y-5">
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiDroplet className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
                Colores de acento
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Seleccioná los tonos para tu diseño
              </p>
            </div>
          </div>
          <span className="t-badge t-badge-accent shrink-0">
            {isSingleMode ? activeAccent.singleLabel : activeAccent.label}
          </span>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {ACCENT_PRESETS.map((preset) => {
                const active = appearance.accent === preset.id && isSingleMode;
                const swatchColor = isDark
                  ? preset.darkAccent
                  : preset.lightAccent;
                return (
                  <button
                    key={`single-${preset.id}`}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      void persistAppearance(
                        { accent: preset.id, accentMode: "single" },
                        `Color ${preset.singleLabel} aplicado`,
                      );
                    }}
                    className={`t-chip h-11 justify-between px-3.5 ${
                      active ? "t-chip-active" : ""
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="size-3.5 shrink-0 rounded-full ring-1 ring-black/15"
                        style={{ backgroundColor: swatchColor }}
                      />
                      <span className="truncate">{preset.singleLabel}</span>
                    </span>
                    {active && <FiCheck className="size-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {ACCENT_PRESETS.map((preset) => {
                const active = appearance.accent === preset.id && !isSingleMode;
                const swatchColor = isDark
                  ? preset.darkAccent
                  : preset.lightAccent;
                const swatchColor2 = isDark
                  ? preset.darkAccent2
                  : preset.lightAccent2;
                return (
                  <button
                    key={`dual-${preset.id}`}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      void persistAppearance(
                        { accent: preset.id, accentMode: "dual" },
                        `Paleta ${preset.label} aplicada`,
                      );
                    }}
                    className={`t-chip h-11 justify-between px-3.5 ${
                      active ? "t-chip-active" : ""
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center shrink-0">
                        <span
                          className="size-3.5 rounded-full ring-1 ring-black/15"
                          style={{ backgroundColor: swatchColor }}
                        />
                        <span
                          className="-ml-1.5 size-3.5 rounded-full ring-2 ring-(--t-card)"
                          style={{ backgroundColor: swatchColor2 }}
                        />
                      </span>
                      <span className="truncate">{preset.label}</span>
                    </span>
                    {active && <FiCheck className="size-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
