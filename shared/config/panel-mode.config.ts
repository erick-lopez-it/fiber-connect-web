const PANEL_ONLY_DISABLED_VALUES = new Set(["false", "0"]);

export function isPanelOnlyMode(
  envOverride?: Record<string, string | undefined>,
): boolean {
  const raw =
    envOverride !== undefined
      ? envOverride.NEXT_PUBLIC_PANEL_ONLY
      : process.env.NEXT_PUBLIC_PANEL_ONLY;

  if (typeof raw !== "string") {
    return true;
  }

  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  return !PANEL_ONLY_DISABLED_VALUES.has(normalized);
}
