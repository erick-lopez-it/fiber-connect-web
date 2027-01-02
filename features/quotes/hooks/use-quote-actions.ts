"use client";

import { useState } from "react";
import type { PaymentMethod } from "@/shared/types/orders.types";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { Quote, QuoteStatus } from "../quotes.types";

interface UseQuoteActionsOptions {
  updateQuoteStatus: (id: string, status: QuoteStatus) => Promise<void>;
  duplicateQuote: (source: Quote) => Promise<Quote>;
  deleteQuote: (id: string) => Promise<void>;
  convertQuoteOnServer: (
    id: string,
    paymentMethod: PaymentMethod,
  ) => Promise<{ orderNumber: string; quoteNumber: string }>;
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
}

export function useQuoteActions({
  updateQuoteStatus,
  duplicateQuote,
  deleteQuote,
  convertQuoteOnServer,
  showSuccess,
  showError,
}: UseQuoteActionsOptions) {
  const [previewQuote, setPreviewQuote] = useState<Quote | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [convertQuote, setConvertQuote] = useState<Quote | null>(null);

  const handleConvertQuoteToOrder = async (
    target: Quote,
    paymentMethod: PaymentMethod,
  ) => {
    if (target.items.length === 0) return;
    if (target.status !== "APPROVED") {
      showError(
        "Presupuesto no aprobado",
        "Aprobá el presupuesto antes de convertirlo en orden.",
      );
      return;
    }
    try {
      const result = await convertQuoteOnServer(target.id, paymentMethod);
      setConvertQuote(null);
      showSuccess(
        "Orden generada",
        `Se creó la orden #${result.orderNumber} desde ${result.quoteNumber}.`,
      );
    } catch (err) {
      showError(
        "Error al convertir",
        getErrorMessage(err, "No se pudo convertir el presupuesto"),
      );
    }
  };

  const handleStatusChange = async (id: string, status: QuoteStatus) => {
    try {
      await updateQuoteStatus(id, status);
    } catch (err) {
      showError(
        "Error al actualizar estado",
        getErrorMessage(err, "No se pudo actualizar el estado"),
      );
    }
  };

  const handleDuplicateQuote = async (source: Quote) => {
    try {
      const copy = await duplicateQuote(source);
      showSuccess("Presupuesto duplicado", `Creado ${copy.quoteNumber}`);
    } catch (err) {
      showError(
        "Error al duplicar",
        getErrorMessage(err, "No se pudo duplicar el presupuesto"),
      );
    }
  };

  const handleDeleteQuote = async (id: string) => {
    try {
      await deleteQuote(id);
      setDeleteConfirmId(null);
      showSuccess("Eliminado", "Presupuesto eliminado.");
    } catch (err) {
      showError(
        "Error al eliminar",
        getErrorMessage(err, "No se pudo eliminar el presupuesto"),
      );
    }
  };

  return {
    previewQuote,
    setPreviewQuote,
    deleteConfirmId,
    setDeleteConfirmId,
    convertQuote,
    setConvertQuote,
    handleConvertQuoteToOrder,
    handleStatusChange,
    handleDuplicateQuote,
    handleDeleteQuote,
  };
}
