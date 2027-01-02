"use client";

import { useCallback, useEffect, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import type { PaymentMethod } from "@/shared/types/orders.types";
import { apiDelete, apiPatch, apiPost } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { fetchAllPaginated } from "@/shared/utils/paginated-fetch";
import type { Quote, QuoteItem, QuoteStatus } from "../quotes.types";

interface BackendQuoteItem {
  id: string;
  kind: QuoteItem["kind"];
  productId?: string | null;
  serviceId?: string | null;
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

interface BackendQuote {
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
  convertedOrderNumber?: string | null;
  createdAt: string;
  updatedAt: string;
  items?: BackendQuoteItem[];
}

function mapFromBackend(q: BackendQuote): Quote {
  return {
    id: q.id,
    quoteNumber: q.quoteNumber,
    title: q.title ?? "",
    customerName: q.customerName,
    customerPhone: q.customerPhone ?? "",
    customerEmail: q.customerEmail ?? "",
    customerAddress: q.customerAddress ?? "",
    status: q.status,
    issuedAt: q.issuedAt.slice(0, 10),
    validUntil: q.validUntil.slice(0, 10),
    discountPercent: q.discountPercent ?? 0,
    taxPercent: q.taxPercent ?? 0,
    paymentTerms: q.paymentTerms ?? "",
    notes: q.notes ?? "",
    convertedOrderNumber: q.convertedOrderNumber ?? undefined,
    createdAt: q.createdAt,
    updatedAt: q.updatedAt,
    items: (q.items ?? []).map((i) => ({
      id: i.id,
      kind: i.kind,
      refId: i.productId ?? i.serviceId ?? undefined,
      name: i.name,
      description: i.description ?? "",
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    })),
  };
}

function toIsoDate(val?: string): string | undefined {
  if (!val) return undefined;
  return /^\d{4}-\d{2}-\d{2}$/.test(val) ? `${val}T12:00:00.000Z` : val;
}

function mapItemsToBackend(items: readonly QuoteItem[]) {
  return items.map((i) => ({
    kind: i.kind,
    productId: i.kind === "PRODUCT" ? (i.refId ?? null) : null,
    serviceId: i.kind === "SERVICE" ? (i.refId ?? null) : null,
    name: i.name,
    description: i.description ?? "",
    quantity: i.quantity,
    unitPrice: i.unitPrice,
  }));
}

function mapQuotePayload(
  patch: Partial<Omit<Quote, "id" | "createdAt">>,
): Record<string, unknown> {
  return {
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.customerName !== undefined
      ? { customerName: patch.customerName }
      : {}),
    ...(patch.customerPhone !== undefined
      ? { customerPhone: patch.customerPhone }
      : {}),
    ...(patch.customerEmail !== undefined
      ? { customerEmail: patch.customerEmail }
      : {}),
    ...(patch.customerAddress !== undefined
      ? { customerAddress: patch.customerAddress }
      : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.issuedAt !== undefined
      ? { issuedAt: toIsoDate(patch.issuedAt) }
      : {}),
    ...(patch.validUntil !== undefined
      ? { validUntil: toIsoDate(patch.validUntil) }
      : {}),
    ...(patch.discountPercent !== undefined
      ? { discountPercent: patch.discountPercent }
      : {}),
    ...(patch.taxPercent !== undefined ? { taxPercent: patch.taxPercent } : {}),
    ...(patch.paymentTerms !== undefined
      ? { paymentTerms: patch.paymentTerms }
      : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
    ...(patch.items !== undefined
      ? { items: mapItemsToBackend(patch.items) }
      : {}),
  };
}

export function buildNextQuoteNumber(existing: readonly Quote[]): string {
  const used = new Set(existing.map((q) => q.quoteNumber));
  for (let attempt = 0; attempt < 25; attempt++) {
    const code = Math.floor(100000 + Math.random() * 900000);
    const candidate = `FC-${code}`;
    if (!used.has(candidate)) return candidate;
  }
  return `FC-${String(Date.now()).slice(-6)}`;
}

export function useQuotes() {
  const auth = useOptionalSession();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadQuotes = useCallback(async () => {
    if (!auth?.isAuthenticated) {
      setQuotes([]);
      setError(null);
      setLoaded(true);
      return;
    }
    setError(null);
    try {
      const rows = await fetchAllPaginated<BackendQuote>(
        API_CONFIG.ENDPOINTS.QUOTES,
      );
      setQuotes(rows.map(mapFromBackend));
    } catch (err) {
      setError(getErrorMessage(err, "No se pudieron cargar los presupuestos"));
    } finally {
      setLoaded(true);
    }
  }, [auth?.isAuthenticated]);

  useEffect(() => {
    void loadQuotes();
  }, [loadQuotes]);

  const createQuote = useCallback(
    async (
      input: Omit<Quote, "id" | "createdAt" | "updatedAt">,
    ): Promise<Quote> => {
      if (!auth?.isAuthenticated) {
        const now = new Date().toISOString();
        const created: Quote = {
          ...input,
          id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `q-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
        };
        setQuotes((prev) => [created, ...prev]);
        return created;
      }

      const remote = await apiPost<BackendQuote>(API_CONFIG.ENDPOINTS.QUOTES, {
        title: input.title,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        customerAddress: input.customerAddress,
        status: input.status,
        issuedAt: toIsoDate(input.issuedAt),
        validUntil: toIsoDate(input.validUntil),
        discountPercent: input.discountPercent,
        taxPercent: input.taxPercent,
        paymentTerms: input.paymentTerms,
        notes: input.notes,
        items: mapItemsToBackend(input.items),
      });
      const mapped = mapFromBackend(remote);
      setQuotes((prev) => [mapped, ...prev]);
      return mapped;
    },
    [auth?.isAuthenticated],
  );

  const updateQuote = useCallback(
    async (
      id: string,
      patch: Partial<Omit<Quote, "id" | "createdAt">>,
    ): Promise<Quote | undefined> => {
      if (!auth?.isAuthenticated) {
        const now = new Date().toISOString();
        setQuotes((prev) =>
          prev.map((q) =>
            q.id === id ? { ...q, ...patch, updatedAt: now } : q,
          ),
        );
        return;
      }

      const remote = await apiPatch<BackendQuote>(
        `${API_CONFIG.ENDPOINTS.QUOTES}/${id}`,
        mapQuotePayload(patch),
      );
      const mapped = mapFromBackend(remote);
      setQuotes((prev) => prev.map((q) => (q.id === id ? mapped : q)));
      return mapped;
    },
    [auth?.isAuthenticated],
  );

  const updateQuoteStatus = useCallback(
    async (id: string, status: QuoteStatus): Promise<void> => {
      await updateQuote(id, { status });
    },
    [updateQuote],
  );

  const deleteQuote = useCallback(
    async (id: string): Promise<void> => {
      if (auth?.isAuthenticated) {
        await apiDelete(`${API_CONFIG.ENDPOINTS.QUOTES}/${id}`);
      }
      setQuotes((prev) => prev.filter((q) => q.id !== id));
    },
    [auth?.isAuthenticated],
  );

  const duplicateQuote = useCallback(
    async (source: Quote): Promise<Quote> => {
      if (!auth?.isAuthenticated) {
        const now = new Date().toISOString();
        const copy: Quote = {
          ...source,
          id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `q-${Date.now()}`,
          quoteNumber: buildNextQuoteNumber(quotes),
          status: "DRAFT",
          issuedAt: now.slice(0, 10),
          createdAt: now,
          updatedAt: now,
          items: source.items.map((item) => ({
            ...item,
            id: `${item.id}-copy-${Date.now()}`,
          })),
        };
        setQuotes((prev) => [copy, ...prev]);
        return copy;
      }

      const remote = await apiPost<BackendQuote>(
        API_CONFIG.ENDPOINTS.QUOTES_DUPLICATE(source.id),
      );
      const mapped = mapFromBackend(remote);
      setQuotes((prev) => [mapped, ...prev]);
      return mapped;
    },
    [auth?.isAuthenticated, quotes],
  );

  const convertQuote = useCallback(
    async (
      id: string,
      paymentMethod: PaymentMethod,
    ): Promise<{
      quoteId: string;
      quoteNumber: string;
      orderId: string;
      orderNumber: string;
      total: number;
    }> => {
      const result = await apiPost<{
        quoteId: string;
        quoteNumber: string;
        orderId: string;
        orderNumber: string;
        total: number;
      }>(API_CONFIG.ENDPOINTS.QUOTES_CONVERT(id), { paymentMethod });

      setQuotes((prev) =>
        prev.map((q) =>
          q.id === id
            ? {
                ...q,
                status: "APPROVED",
                convertedOrderNumber: result.orderNumber,
                updatedAt: new Date().toISOString(),
              }
            : q,
        ),
      );

      return result;
    },
    [],
  );

  return {
    quotes,
    loaded,
    error,
    refetch: loadQuotes,
    createQuote,
    updateQuote,
    updateQuoteStatus,
    deleteQuote,
    duplicateQuote,
    convertQuote,
    getNextQuoteNumber: () => buildNextQuoteNumber(quotes),
  };
}
