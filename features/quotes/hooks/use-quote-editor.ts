"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { extractCustomFields } from "@/features/custom-fields/custom-fields.types";
import {
  useEntityCustomFieldsForm,
  useHydrateEntityCustomFields,
} from "@/features/custom-fields/hooks/use-entity-custom-fields-form";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiGet, apiPatch } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  createCustomQuoteItem,
  createEmptyDraft,
  createProductQuoteItem,
  createServiceQuoteItem,
  quoteToDraft,
  validateQuoteDraft,
} from "../quote-editor.utils";
import type {
  Quote,
  QuoteCatalogProduct,
  QuoteCatalogService,
  QuoteCustomerOption,
  QuoteDraft,
  QuoteItem,
  QuoteItemError,
  QuotesTab,
} from "../quotes.types";
import { buildNextQuoteNumber, type useQuotes } from "./use-quotes";

type QuotesEditorApi = Pick<
  ReturnType<typeof useQuotes>,
  "loaded" | "getNextQuoteNumber" | "createQuote" | "updateQuote"
>;

export interface UseQuoteEditorOptions {
  quotesApi: QuotesEditorApi;
  isNewFromQuery: boolean;
  activeTab: QuotesTab;
  setActiveTab: (tab: QuotesTab) => void;
  defaultQuoteValidDays?: number;
  products: readonly QuoteCatalogProduct[];
  services: readonly QuoteCatalogService[];
  existingCustomers: readonly QuoteCustomerOption[];
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
}

export function useQuoteEditor(opts: UseQuoteEditorOptions) {
  const { quotesApi, isNewFromQuery, activeTab, setActiveTab } = opts;
  const auth = useOptionalSession();
  const cfForm = useEntityCustomFieldsForm("QUOTE");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuoteDraft>(() =>
    createEmptyDraft(buildNextQuoteNumber([])),
  );
  const [quoteErrors, setQuoteErrors] = useState<Record<string, string>>({});
  const [itemErrors, setItemErrors] = useState<Record<string, QuoteItemError>>(
    {},
  );
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const initialDraftJsonRef = useRef(
    JSON.stringify(createEmptyDraft(buildNextQuoteNumber([]))),
  );
  const getNextQuoteNumberRef = useRef(quotesApi.getNextQuoteNumber);
  getNextQuoteNumberRef.current = quotesApi.getNextQuoteNumber;

  const isDirty = useMemo(
    () =>
      activeTab === "editor" &&
      (JSON.stringify(draft) !== initialDraftJsonRef.current || cfForm.isDirty),
    [activeTab, draft, cfForm.isDirty],
  );

  const openDraft = useCallback(
    (
      next: QuoteDraft,
      id: string | null,
      nextCustomFields: Record<string, unknown> = {},
    ) => {
      initialDraftJsonRef.current = JSON.stringify(next);
      setEditingId(id);
      setDraft(next);
      cfForm.reset(nextCustomFields);
      setQuoteErrors({});
      setItemErrors({});
      setActiveTab("editor");
    },
    [setActiveTab, cfForm.reset],
  );

  const cfIsDirtyRef = useRef(cfForm.isDirty);
  cfIsDirtyRef.current = cfForm.isDirty;

  useHydrateEntityCustomFields(
    Boolean(
      editingId &&
        auth?.isAuthenticated &&
        cfForm.definitions.length > 0 &&
        !cfForm.hasInitialValues &&
        !cfForm.isDirty,
    ),
    () => apiGet(`${API_CONFIG.ENDPOINTS.QUOTES}/${editingId}`),
    (remote) => {
      if (!cfIsDirtyRef.current) {
        cfForm.reset(remote);
      }
    },
  );

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const makeEmptyDraft = useCallback(
    () =>
      createEmptyDraft(getNextQuoteNumberRef.current(), {
        validDays: opts.defaultQuoteValidDays,
      }),
    [opts.defaultQuoteValidDays],
  );

  const initializedNewFromQueryRef = useRef(false);

  useEffect(() => {
    if (!quotesApi.loaded || !isNewFromQuery) return;
    if (initializedNewFromQueryRef.current) return;
    initializedNewFromQueryRef.current = true;
    openDraft(makeEmptyDraft(), null);
  }, [quotesApi.loaded, isNewFromQuery, makeEmptyDraft, openDraft]);

  const startNewQuote = () => openDraft(makeEmptyDraft(), null);

  const startEditQuote = (quote: Quote) =>
    openDraft(quoteToDraft(quote), quote.id, extractCustomFields(quote));

  const requestReturnToList = () => {
    if (isDirty) setDiscardConfirmOpen(true);
    else setActiveTab("list");
  };

  const confirmDiscardAndReturn = () => {
    setDiscardConfirmOpen(false);
    setActiveTab("list");
  };

  const updateField = <K extends keyof QuoteDraft>(
    field: K,
    value: QuoteDraft[K],
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    const key = String(field);
    if (quoteErrors[key]) setQuoteErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleSelectExistingCustomer = (customerKey: string) => {
    const customer = opts.existingCustomers.find((c) => c.key === customerKey);
    if (!customer) return;
    setDraft((prev) => ({
      ...prev,
      customerName: customer.name,
      customerPhone: customer.phone ?? prev.customerPhone,
      customerEmail: customer.email ?? prev.customerEmail,
      customerAddress: customer.address ?? prev.customerAddress,
    }));
  };

  const appendItem = (item: QuoteItem) =>
    setDraft((prev) => ({ ...prev, items: [...prev.items, item] }));

  const addProductItem = () => {
    const product = opts.products.find((p) => p.id === selectedProductId);
    if (!product) return;
    appendItem(createProductQuoteItem(product));
    setSelectedProductId("");
  };

  const addServiceItem = () => {
    const service = opts.services.find((s) => s.id === selectedServiceId);
    if (!service) return;
    appendItem(createServiceQuoteItem(service));
    setSelectedServiceId("");
  };

  const addCustomItem = () => appendItem(createCustomQuoteItem());

  const updateItem = (itemId: string, patch: Partial<QuoteItem>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId ? { ...it, ...patch } : it,
      ),
    }));
    const existingErr = itemErrors[itemId];
    if (!existingErr) return;
    const nextErr: QuoteItemError = { ...existingErr };
    let changed = false;
    for (const key of ["name", "quantity", "unitPrice"] as const) {
      if (key in patch && nextErr[key]) {
        nextErr[key] = undefined;
        changed = true;
      }
    }
    if (changed) setItemErrors((prev) => ({ ...prev, [itemId]: nextErr }));
  };

  const removeItem = (itemId: string) =>
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== itemId),
    }));

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    const {
      quoteErrors: nextQ,
      itemErrors: nextI,
      isValid,
    } = validateQuoteDraft(draft);
    const nextCf = cfForm.validate();
    setQuoteErrors(nextQ);
    setItemErrors(nextI);
    if (!isValid || Object.keys(nextCf).length > 0) {
      opts.showError("Revisá los campos marcados antes de guardar");
      return;
    }

    try {
      const saved = editingId
        ? await quotesApi.updateQuote(editingId, draft)
        : await quotesApi.createQuote(draft);
      const savedId = editingId ?? saved?.id;
      const cfPayload = cfForm.buildPayload();
      if (savedId && auth?.isAuthenticated && cfPayload) {
        await apiPatch(`${API_CONFIG.ENDPOINTS.QUOTES}/${savedId}`, {
          customFields: cfPayload,
        });
      }
      opts.showSuccess(
        editingId ? "Presupuesto actualizado" : "Presupuesto creado",
        `${draft.quoteNumber} guardado.`,
      );
      setActiveTab("list");
    } catch (err) {
      opts.showError(
        "Error al guardar",
        getErrorMessage(err, "No se pudo guardar el presupuesto"),
      );
    }
  };

  const liveDraftAsQuote: Quote = useMemo(
    () => ({
      id: editingId ?? "preview",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...draft,
    }),
    [editingId, draft],
  );

  return {
    editingId,
    draft,
    customFieldDefs: cfForm.definitions,
    customFields: cfForm.values,
    customFieldErrors: cfForm.errors,
    quoteErrors,
    itemErrors,
    selectedProductId,
    setSelectedProductId,
    selectedServiceId,
    setSelectedServiceId,
    discardConfirmOpen,
    setDiscardConfirmOpen,
    liveDraftAsQuote,
    startNewQuote,
    startEditQuote,
    requestReturnToList,
    confirmDiscardAndReturn,
    updateField,
    updateCustomFields: cfForm.updateValues,
    handleSelectExistingCustomer,
    addProductItem,
    addServiceItem,
    addCustomItem,
    updateItem,
    removeItem,
    handleSaveQuote,
  };
}

export type QuoteEditorState = ReturnType<typeof useQuoteEditor>;
