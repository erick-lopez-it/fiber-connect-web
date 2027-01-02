"use client";

import { useState } from "react";
import { FiX } from "react-icons/fi";
import type { Product } from "@/features/products/products.types";
import {
  calculateAdjustedPrice,
  type PriceRoundingStep,
} from "@/features/products/products-price.utils";
import ModalDialog from "@/shared/ui/modal-dialog";
import { formatCurrency } from "@/shared/utils/formatters";
import { moneyToNumber } from "@/shared/utils/money";

export interface ProductsBulkPriceModalProps {
  isOpen: boolean;
  selectedProducts: Product[];
  bulkProgress: string | null;
  onClose: () => void;
  onApply: (deltaPercent: number, rounding: PriceRoundingStep) => Promise<void>;
}

export function ProductsBulkPriceModal({
  isOpen,
  selectedProducts,
  bulkProgress,
  onClose,
  onApply,
}: ProductsBulkPriceModalProps) {
  const [priceDeltaInput, setPriceDeltaInput] = useState("10");
  const [priceError, setPriceError] = useState("");
  const [priceRounding, setPriceRounding] = useState<PriceRoundingStep>(0);

  const parsedDelta = Number.parseFloat(priceDeltaInput);
  const priceDeltaPercent = Number.isFinite(parsedDelta) ? parsedDelta : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProducts.length === 0) return;

    if (!priceDeltaInput.trim()) {
      setPriceError("Este campo es obligatorio");
      return;
    }
    if (!Number.isFinite(parsedDelta)) {
      setPriceError("Ingresá un porcentaje válido");
      return;
    }
    if (parsedDelta === 0) {
      setPriceError("Ingresá un porcentaje distinto de 0");
      return;
    }
    if (parsedDelta < -90 || parsedDelta > 500) {
      setPriceError("Debe estar entre -90% y 500%");
      return;
    }
    setPriceError("");
    await onApply(priceDeltaPercent, priceRounding);
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={() => !bulkProgress && onClose()}
      dismissible={!bulkProgress}
      ariaLabel="Ajuste masivo de precios"
      className="w-full max-w-lg"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative w-full rounded-3xl bg-(--t-raised) text-(--t-text) p-6 shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-semibold text-(--t-text)">
              Ajustar precios ({selectedProducts.length} productos)
            </h3>
            <p className="text-[12.5px] text-(--t-muted) mt-0.5">
              Aplicá un porcentaje de aumento o descuento con redondeo
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(bulkProgress)}
            onClick={onClose}
            className="t-ibtn shrink-0"
            aria-label="Cerrar"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="bulk-pct" className="t-field-label">
              Variación
            </label>
            <div className="t-input-group">
              <input
                id="bulk-pct"
                type="number"
                min={-90}
                max={500}
                step="0.5"
                value={priceDeltaInput}
                onChange={(e) => {
                  setPriceDeltaInput(e.target.value);
                  if (priceError) setPriceError("");
                }}
                aria-invalid={Boolean(priceError)}
                className="t-input-group-field"
              />
              <span aria-hidden="true" className="t-input-affix-end">
                %
              </span>
            </div>
            {priceError && (
              <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
                {priceError}
              </span>
            )}
          </div>
          <div>
            <label htmlFor="bulk-round" className="t-field-label">
              Redondeo
            </label>
            <select
              id="bulk-round"
              value={priceRounding}
              onChange={(e) =>
                setPriceRounding(
                  Number.parseInt(e.target.value, 10) as PriceRoundingStep,
                )
              }
              className="t-select custom-select w-full"
            >
              <option value={0}>Sin redondeo</option>
              <option value={100}>Múltiplos de $100</option>
              <option value={500}>Múltiplos de $500</option>
              <option value={1000}>Múltiplos de $1.000</option>
            </select>
          </div>
        </div>

        <div className="max-h-52 overflow-y-auto rounded-2xl bg-(--t-card-2) p-3 space-y-2 text-[12.5px]">
          {selectedProducts.slice(0, 8).map((prod) => {
            const current = moneyToNumber(prod.price);
            const next = calculateAdjustedPrice(
              current,
              priceDeltaPercent,
              priceRounding,
            );
            return (
              <div
                key={prod.id}
                className="flex items-center justify-between gap-3"
              >
                <span className="truncate font-medium text-(--t-text)">
                  {prod.name}
                </span>
                <span className="shrink-0 text-(--t-muted)">
                  {formatCurrency(current)} →{" "}
                  <strong className="text-(--t-text)">
                    {formatCurrency(next)}
                  </strong>
                </span>
              </div>
            );
          })}
          {selectedProducts.length > 8 && (
            <p className="text-[11.5px] text-(--t-muted) text-center pt-1">
              +{selectedProducts.length - 8} productos más
            </p>
          )}
        </div>

        <div className="t-modal-footer">
          <button
            type="button"
            disabled={Boolean(bulkProgress)}
            onClick={onClose}
            className="t-btn"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={Boolean(bulkProgress)}
            className="t-btn-primary disabled:opacity-50"
          >
            {bulkProgress ? `Actualizando ${bulkProgress}…` : "Aplicar precios"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
