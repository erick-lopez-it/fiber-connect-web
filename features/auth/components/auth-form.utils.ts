import { isPanelOnlyMode } from "@/shared/config/panel-mode.config";
import {
  parseOtpDigits,
  validateLoginField,
} from "@/shared/utils/form-validation";

export { parseOtpDigits, validateLoginField };

export const OTP_LENGTH = 6;

export const OTP_SLOTS = [
  "otp-0",
  "otp-1",
  "otp-2",
  "otp-3",
  "otp-4",
  "otp-5",
] as const;

export interface AuthFeedback {
  message: string;
  kind: "network" | "auth";
}

export interface OtpSlotState {
  char: string;
  isFilled: boolean;
  isActive: boolean;
  isSelected: boolean;
  showCaret: boolean;
}

export function sanitizeOtpCode(raw: string, length = OTP_LENGTH): string {
  return raw.replace(/\D/g, "").slice(0, length);
}

export function applyOtpPaste(
  currentValue: string,
  selectionStart: number,
  selectionEnd: number,
  pastedRaw: string,
  length = OTP_LENGTH,
): string {
  const digits = pastedRaw.replace(/\D/g, "");
  if (!digits) return currentValue;

  if (
    digits.length >= length ||
    currentValue.length === 0 ||
    (selectionStart === 0 && selectionEnd >= currentValue.length)
  ) {
    return digits.slice(0, length);
  }

  const start = Math.max(0, Math.min(selectionStart, currentValue.length));
  const end = Math.max(start, Math.min(selectionEnd, currentValue.length));
  const merged =
    currentValue.slice(0, start) + digits + currentValue.slice(end);
  return merged.slice(0, length);
}

export function computeOtpSlotStates(
  value: string,
  selection: readonly [number, number],
  isFocused: boolean,
  length = OTP_LENGTH,
): OtpSlotState[] {
  const clean = sanitizeOtpCode(value, length);
  const start = Math.max(0, Math.min(selection[0], length));
  const end = Math.max(start, Math.min(selection[1], length));
  const hasRangeSelection = isFocused && start !== end;
  const activeIndex =
    isFocused && !hasRangeSelection
      ? Math.min(Math.max(start, 0), length - 1)
      : -1;

  return Array.from({ length }, (_, index) => {
    const char = clean[index] ?? "";
    const isFilled = Boolean(char);
    const isSelected = hasRangeSelection && index >= start && index < end;
    const isActive = index === activeIndex;
    const showCaret = isActive && !isFilled;

    return {
      char,
      isFilled,
      isActive,
      isSelected,
      showCaret,
    };
  });
}

export function classifyAuthError(rawMessage: string): AuthFeedback {
  const clean = rawMessage.trim().replace(/\.+$/, "");
  const lower = clean.toLowerCase();
  const isNetwork =
    lower.includes("sin conexión") ||
    lower.includes("no pudimos conectar") ||
    lower.includes("servicio no disponible") ||
    lower.includes("tiempo de espera");
  return {
    message: clean || "No se pudo completar la operación",
    kind: isNetwork ? "network" : "auth",
  };
}

export function hasUnsafePathChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return true;
  }
  return false;
}

function isSafeDashboardTarget(value: string): boolean {
  return (
    value === "/dashboard" ||
    value.startsWith("/dashboard/") ||
    value.startsWith("/dashboard?")
  );
}

export function resolveNextPath(
  raw: string | null,
  fallback = "/dashboard",
  panelOnly = isPanelOnlyMode(),
): string {
  if (
    !raw?.startsWith("/") ||
    raw.startsWith("//") ||
    hasUnsafePathChars(raw)
  ) {
    return fallback;
  }
  if (
    raw === "/login" ||
    raw.startsWith("/login?") ||
    raw.startsWith("/login/")
  ) {
    return fallback;
  }
  if (panelOnly && !isSafeDashboardTarget(raw)) {
    return fallback;
  }
  return raw;
}

function maskSegment(value: string, visiblePrefix: number): string {
  if (value.length <= 1) return "*";
  if (value.length === 2) return `${value[0]}*`;
  if (value.length === 3) return `${value[0]}**`;
  const keep = Math.min(visiblePrefix, value.length - 1);
  return `${value.slice(0, keep)}***`;
}

export function maskEmail(rawEmail: string): string {
  const trimmed = rawEmail.trim();
  if (!trimmed) return "";

  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return maskSegment(trimmed, 1);
  }

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const maskedLocal = maskSegment(local, 2);

  const dotIndex = domain.indexOf(".");
  if (dotIndex <= 0 || dotIndex === domain.length - 1) {
    return `${maskedLocal}@${maskSegment(domain, 1)}`;
  }

  const domainName = domain.slice(0, dotIndex);
  const domainRest = domain.slice(dotIndex + 1);
  return `${maskedLocal}@${maskSegment(domainName, 1)}.${domainRest}`;
}
