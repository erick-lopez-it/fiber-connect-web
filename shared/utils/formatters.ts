import { type MoneyValue, moneyToNumber } from "@/shared/utils/money";

export const formatPrice = (price: MoneyValue): string => {
  return moneyToNumber(price).toLocaleString("es-AR");
};

export const formatCurrency = (value: MoneyValue): string => {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(moneyToNumber(value));
};

export function getInitials(
  name?: string | null,
  email?: string | null,
  fallback = "FC",
): string {
  const trimmed = (name ?? "").trim();
  if (trimmed) {
    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return trimmed.slice(0, 2).toUpperCase();
  }
  const trimmedEmail = (email ?? "").trim();
  if (trimmedEmail) {
    return trimmedEmail.slice(0, 2).toUpperCase();
  }
  return fallback;
}
