"use client";

import Link from "next/link";
import { useState } from "react";
import { FiAlertTriangle, FiShoppingBag, FiX } from "react-icons/fi";
import type { PaymentMethod } from "@/shared/types/orders.types";
import ModalDialog from "@/shared/ui/modal-dialog";
import { formatCurrency } from "@/shared/utils/formatters";
import type { Quote } from "../quotes.types";

interface QuoteConvertModalProps {
  quote: Quote | null;
  onClose: () => void;
  onConvert: (quote: Quote, paymentMethod: PaymentMethod) => Promise<void>;
}

export default function QuoteConvertModal({
  quote,
  onClose,
  onConvert,
}: QuoteConvertModalProps) {
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("TRANSFERENCIA");
  const [isConverting, setIsConverting] = useState(false);

  const handleConfirm = async () => {
    if (!quote) return;
    setIsConverting(true);
    try {
      await onConvert(quote, paymentMethod);
    } finally {
      setIsConverting(false);
    }
  };

  const productItems =
    quote?.items.filter((i) => i.kind === "PRODUCT" && i.refId) ?? [];
  const excludedItems =
    quote?.items.filter((i) => i.kind === "SERVICE" || i.kind === "CUSTOM") ??
    [];

  return (
    <ModalDialog
      isOpen={Boolean(quote)}
      onClose={() => !isConverting && onClose()}
      dismissible={!isConverting}
      ariaLabel="Convertir presupuesto en orden"
      className="w-full max-w-md"
    >
      {quote && (
        <div className="relative w-full rounded-3xl bg-(--t-raised) text-(--t-text) p-6 shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[17px] font-semibold text-(--t-text)">
                Convertir {quote.quoteNumber} en orden
              </h3>
              <p className="text-[12.5px] text-(--t-muted) mt-0.5">
                Cliente: {quote.customerName}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isConverting}
              className="t-ibtn shrink-0 disabled:opacity-50"
              aria-label="Cerrar"
            >
              <FiX className="size-4" />
            </button>
          </div>

          {productItems.length > 0 ? (
            <>
              <div className="rounded-2xl bg-(--t-card-2) p-3.5 space-y-1.5 text-[12.5px]">
                <p className="font-semibold text-(--t-text)">
                  Productos incluidos:
                </p>
                {productItems.map((i) => (
                  <div
                    key={i.id}
                    className="flex justify-between text-(--t-muted)"
                  >
                    <span className="truncate">
                      {i.name} ×{i.quantity}
                    </span>
                    <span className="font-semibold text-(--t-text) tabular-nums">
                      {formatCurrency(i.quantity * i.unitPrice)}
                    </span>
                  </div>
                ))}
              </div>

              {excludedItems.length > 0 && (
                <div
                  role="alert"
                  className="rounded-2xl border border-current/20 bg-(--t-warn-soft) p-3.5 text-[12.5px] text-(--t-warn) space-y-1.5"
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <FiAlertTriangle className="size-4 shrink-0" />
                    <span>Ítems excluidos de la orden de producto</span>
                  </div>
                  <p className="opacity-90">
                    Los siguientes servicios o ítems personalizados no se
                    incluirán en la orden de producto:
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {excludedItems.map((i) => (
                      <li key={i.id}>
                        {i.name || "Ítem sin nombre"} ×{i.quantity}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <label htmlFor="conv-payment" className="t-field-label">
                  Método de pago
                </label>
                <select
                  id="conv-payment"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="t-select custom-select w-full"
                >
                  <option value="TRANSFERENCIA">Transferencia</option>
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="TARJETA_CREDITO">Tarjeta de crédito</option>
                  <option value="TARJETA_DEBITO">Tarjeta de débito</option>
                </select>
              </div>

              <div className="t-modal-footer">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isConverting}
                  className="t-btn disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isConverting}
                  onClick={() => void handleConfirm()}
                  className="t-btn-primary disabled:opacity-50"
                >
                  <FiShoppingBag className="size-4" />
                  {isConverting ? "Creando…" : "Crear orden"}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-[13px] text-(--t-muted)">
                Este presupuesto contiene únicamente servicios o ítems
                personalizados. Podés gestionar su coordinación desde la sección
                de solicitudes de servicio.
              </p>
              <div className="t-modal-footer">
                <button type="button" onClick={onClose} className="t-btn">
                  Cerrar
                </button>
                <Link
                  href="/dashboard/orders?view=services"
                  onClick={onClose}
                  className="t-btn-primary"
                >
                  Ir a servicios
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </ModalDialog>
  );
}
