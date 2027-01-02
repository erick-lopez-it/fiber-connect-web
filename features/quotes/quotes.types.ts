import type { MoneyValue } from "@/shared/utils/money";

export type QuoteStatus = "DRAFT" | "SENT" | "APPROVED" | "REJECTED";

export type QuotesTab = "list" | "editor";
export type StatusFilter = "ALL" | QuoteStatus;

export type QuoteItemKind = "PRODUCT" | "SERVICE" | "CUSTOM";

export interface QuoteItem {
  id: string;
  kind: QuoteItemKind;
  refId?: string;
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  title: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  status: QuoteStatus;
  issuedAt: string;
  validUntil: string;
  discountPercent: number;
  taxPercent: number;
  paymentTerms: string;
  notes: string;
  items: QuoteItem[];
  convertedOrderNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export type QuoteDraft = Omit<Quote, "id" | "createdAt" | "updatedAt">;

export interface QuoteCounts {
  ALL: number;
  DRAFT: number;
  SENT: number;
  APPROVED: number;
  REJECTED: number;
  TOTAL_AMOUNT: number;
}

export interface QuoteItemError {
  name?: string;
  quantity?: string;
  unitPrice?: string;
}

export interface QuoteCatalogProduct {
  id: string;
  name: string;
  description?: string | null;
  price: MoneyValue;
}

export interface QuoteCatalogService {
  id: string;
  name: string;
  description?: string | null;
}

export interface QuoteCustomerOption {
  key: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
}

export interface QuoteTotals {
  subtotal: number;
  discountAmount: number;
  taxableBase: number;
  taxAmount: number;
  total: number;
}

export function calculateQuoteTotals(
  items: readonly QuoteItem[],
  discountPercent: number,
  taxPercent: number,
): QuoteTotals {
  const subtotal = items.reduce(
    (sum, item) =>
      sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice),
    0,
  );
  const clampedDiscount = Math.min(100, Math.max(0, discountPercent || 0));
  const clampedTax = Math.min(100, Math.max(0, taxPercent || 0));
  const discountAmount = subtotal * (clampedDiscount / 100);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = taxableBase * (clampedTax / 100);
  const total = taxableBase + taxAmount;

  return {
    subtotal,
    discountAmount,
    taxableBase,
    taxAmount,
    total,
  };
}
