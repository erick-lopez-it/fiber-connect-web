import { downloadCsv, downloadStructuredCsv } from "@/shared/utils/csv-export";
import { isValidCellphone, isValidEmail } from "@/shared/utils/form-validation";
import { moneyToNumber } from "@/shared/utils/money";
import type { ExportFormat } from "@/shared/utils/server-export";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";
import {
  calculateQuoteTotals,
  type Quote,
  type QuoteCatalogProduct,
  type QuoteCatalogService,
  type QuoteCounts,
  type QuoteDraft,
  type QuoteItem,
  type QuoteItemError,
  type QuoteStatus,
  type QuotesTab,
  type StatusFilter,
} from "./quotes.types";

export function parseInitialQuotesTab(
  params: Pick<URLSearchParams, "get">,
): QuotesTab {
  const t = params.get("tab");
  return t === "editor" || params.get("new") === "1" ? "editor" : "list";
}

export function parseInitialStatusFilter(
  params: Pick<URLSearchParams, "get">,
): StatusFilter {
  const st = params.get("status");
  return st === "DRAFT" ||
    st === "SENT" ||
    st === "APPROVED" ||
    st === "REJECTED"
    ? st
    : "ALL";
}

export function createDefaultValidUntil(days = 15): string {
  const date = new Date();
  date.setDate(date.getDate() + Math.max(1, days));
  return date.toISOString().slice(0, 10);
}

export function createEmptyDraft(
  quoteNumber: string,
  defaults?: { validDays?: number },
): QuoteDraft {
  return {
    quoteNumber,
    title: "",
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    customerAddress: "",
    status: "DRAFT",
    issuedAt: new Date().toISOString().slice(0, 10),
    validUntil: createDefaultValidUntil(defaults?.validDays ?? 15),
    discountPercent: 0,
    taxPercent: 0,
    paymentTerms: "",
    notes: "",
    items: [],
  };
}

export function quoteToDraft(quote: Quote): QuoteDraft {
  const {
    id: _id,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    convertedOrderNumber: _orderNum,
    items,
    ...rest
  } = quote;
  return { ...rest, items: items.map((i) => ({ ...i })) };
}

export function getQuoteTotal(quote: Quote): number {
  return calculateQuoteTotals(
    quote.items,
    quote.discountPercent,
    quote.taxPercent,
  ).total;
}

export function computeQuoteCounts(quotes: readonly Quote[]): QuoteCounts {
  const counts: QuoteCounts = {
    ALL: quotes.length,
    DRAFT: 0,
    SENT: 0,
    APPROVED: 0,
    REJECTED: 0,
    TOTAL_AMOUNT: 0,
  };
  for (const q of quotes) {
    counts[q.status] += 1;
    if (q.status !== "REJECTED") counts.TOTAL_AMOUNT += getQuoteTotal(q);
  }
  return counts;
}

export function filterQuotes(
  quotes: readonly Quote[],
  searchTerm: string,
  statusFilter: StatusFilter,
): Quote[] {
  const q = searchTerm.trim().toLowerCase();
  return quotes.filter((item) => {
    const matchesSearch =
      !q ||
      item.quoteNumber.toLowerCase().includes(q) ||
      item.customerName.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q);
    return (
      matchesSearch && (statusFilter === "ALL" || item.status === statusFilter)
    );
  });
}

function createItemId(): string {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createProductQuoteItem(
  product: QuoteCatalogProduct,
): QuoteItem {
  return {
    id: createItemId(),
    kind: "PRODUCT",
    refId: product.id,
    name: product.name,
    description: product.description ?? "",
    quantity: 1,
    unitPrice: moneyToNumber(product.price),
  };
}

export function createServiceQuoteItem(
  service: QuoteCatalogService,
): QuoteItem {
  return {
    id: createItemId(),
    kind: "SERVICE",
    refId: service.id,
    name: service.name,
    description: service.description ?? "",
    quantity: 1,
    unitPrice: 0,
  };
}

export function createCustomQuoteItem(): QuoteItem {
  return {
    id: createItemId(),
    kind: "CUSTOM",
    name: "",
    description: "",
    quantity: 1,
    unitPrice: 0,
  };
}

export function validateQuoteDraft(draft: QuoteDraft): {
  quoteErrors: Record<string, string>;
  itemErrors: Record<string, QuoteItemError>;
  isValid: boolean;
} {
  const quoteErrors: Record<string, string> = {};
  const itemErrors: Record<string, QuoteItemError> = {};

  if (!draft.customerName.trim()) {
    quoteErrors.customerName = "Este campo es obligatorio";
  }
  if (draft.customerPhone.trim() && !isValidCellphone(draft.customerPhone)) {
    quoteErrors.customerPhone = "Ingresá un número de celular válido";
  }
  if (draft.customerEmail.trim() && !isValidEmail(draft.customerEmail)) {
    quoteErrors.customerEmail = "Ingresá un email válido";
  }
  if (!draft.validUntil) {
    quoteErrors.validUntil = "Este campo es obligatorio";
  } else if (draft.issuedAt && draft.validUntil < draft.issuedAt) {
    quoteErrors.validUntil = "La fecha no puede ser anterior a la emisión";
  }
  if (
    !Number.isFinite(draft.discountPercent) ||
    draft.discountPercent < 0 ||
    draft.discountPercent > 100
  ) {
    quoteErrors.discountPercent = "El descuento debe estar entre 0 y 100%";
  }
  if (
    !Number.isFinite(draft.taxPercent) ||
    draft.taxPercent < 0 ||
    draft.taxPercent > 100
  ) {
    quoteErrors.taxPercent = "El impuesto debe estar entre 0 y 100%";
  }
  if (draft.items.length === 0) {
    quoteErrors.items = "Agregá al menos un producto, servicio o ítem";
  }

  for (const item of draft.items) {
    const err: QuoteItemError = {};
    if (!item.name.trim()) err.name = "Este campo es obligatorio";
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      err.quantity = "Mínimo 1";
    }
    if (!Number.isFinite(item.unitPrice) || item.unitPrice <= 0) {
      err.unitPrice = "Debe ser mayor a 0";
    }
    if (Object.keys(err).length > 0) itemErrors[item.id] = err;
  }

  return {
    quoteErrors,
    itemErrors,
    isValid:
      Object.keys(quoteErrors).length === 0 &&
      Object.keys(itemErrors).length === 0,
  };
}

const QUOTE_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "quoteNumber", label: "Número", type: "text", width: 16 },
  { key: "title", label: "Proyecto", type: "text", width: 28 },
  { key: "customerName", label: "Cliente", type: "text", width: 26 },
  { key: "customerPhone", label: "Celular", type: "text", width: 18 },
  { key: "status", label: "Estado", type: "text", width: 15 },
  { key: "issuedAt", label: "Emisión", type: "date" },
  { key: "validUntil", label: "Válido hasta", type: "date" },
  { key: "total", label: "Total", type: "currency", sumTotal: true },
];

export function exportQuotes(
  quotes: readonly Quote[],
  statusLabels: Record<QuoteStatus, string>,
  format: ExportFormat = "xlsx",
): void {
  const rows = quotes.map((q) => ({
    quoteNumber: q.quoteNumber,
    title: q.title,
    customerName: q.customerName,
    customerPhone: q.customerPhone,
    status: statusLabels[q.status],
    issuedAt: q.issuedAt,
    validUntil: q.validUntil,
    total: getQuoteTotal(q),
  }));

  if (format === "xlsx") {
    const counts = computeQuoteCounts(quotes);
    downloadXlsx({
      filename: "presupuestos-fiber-connect.xlsx",
      title: "Presupuestos",
      subtitle: `${rows.length} presupuestos exportados`,
      sheetName: "Presupuestos",
      columns: QUOTE_EXPORT_COLUMNS,
      rows,
      includeSummarySheet: true,
      metadata: [
        { label: "Aprobados", value: counts.APPROVED },
        { label: "Enviados", value: counts.SENT },
        { label: "Borradores", value: counts.DRAFT },
        { label: "Rechazados", value: counts.REJECTED },
      ],
    });
  } else {
    downloadStructuredCsv({
      filename: "presupuestos-fiber-connect.csv",
      columns: QUOTE_EXPORT_COLUMNS,
      rows,
    });
  }
}

export function exportQuotesToCsv(
  quotes: readonly Quote[],
  statusLabels: Record<QuoteStatus, string>,
): void {
  downloadCsv(
    "presupuestos-fiber-connect.csv",
    [
      "Número",
      "Proyecto",
      "Cliente",
      "Celular",
      "Estado",
      "Emisión",
      "Válido hasta",
      "Total",
    ],
    quotes.map((q) => [
      q.quoteNumber,
      q.title,
      q.customerName,
      q.customerPhone,
      statusLabels[q.status],
      q.issuedAt,
      q.validUntil,
      getQuoteTotal(q),
    ]),
  );
}
