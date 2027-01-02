import type { ZodError } from "zod";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function extractValidationErrors(
  error: ZodError,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const fieldName = issue.path[0];
    if (fieldName && typeof fieldName === "string" && !errors[fieldName]) {
      errors[fieldName] = issue.message;
    }
  }
  return errors;
}

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function isValidCellphone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

export function validateProductFormField(
  field: "name" | "description" | "price" | "stock",
  value: string,
): string {
  const trimmed = value.trim();

  if (field === "name") {
    if (!trimmed) return "Este campo es obligatorio";
    if (trimmed.length < 2) return "Debe tener al menos 2 caracteres";
    return "";
  }

  if (field === "description") {
    if (!trimmed) return "Este campo es obligatorio";
    return "";
  }

  if (field === "price") {
    if (!trimmed) return "Este campo es obligatorio";
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return "Ingresá un precio válido";
    if (num < 0) return "El precio no puede ser negativo";
    return "";
  }

  if (!trimmed) return "Este campo es obligatorio";
  const num = Number(trimmed);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return "Ingresá un número entero válido";
  }
  if (num < 0) return "El stock no puede ser negativo";
  return "";
}

export function isGmailAddress(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return isValidEmail(normalized) && normalized.endsWith("@gmail.com");
}

export function validateLoginField(
  field: "email" | "password",
  value: string,
): string {
  const trimmed = value.trim();
  if (field === "email") {
    if (!trimmed) return "Este campo es obligatorio";
    if (!isValidEmail(trimmed)) return "Ingresá un correo electrónico válido";
    return "";
  }
  if (!trimmed) return "Este campo es obligatorio";
  return "";
}

export function parseOtpDigits(raw: string, length = 6): string[] {
  const digits = raw.replace(/\D/g, "").slice(0, length);
  return Array.from({ length }, (_, idx) => digits[idx] ?? "");
}
