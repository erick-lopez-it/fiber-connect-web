"use client";

import { FiPlus, FiTrash2 } from "react-icons/fi";
import { formatCurrency } from "@/shared/utils/formatters";
import { moneyToNumber } from "@/shared/utils/money";
import type {
  QuoteCatalogProduct,
  QuoteCatalogService,
  QuoteItem,
  QuoteItemError,
} from "../quotes.types";

interface QuoteLineItemsEditorProps {
  items: readonly QuoteItem[];
  products: readonly QuoteCatalogProduct[];
  services: readonly QuoteCatalogService[];
  selectedProductId: string;
  onSelectProductId: (id: string) => void;
  selectedServiceId: string;
  onSelectServiceId: (id: string) => void;
  onAddProduct: () => void;
  onAddService: () => void;
  onAddCustom: () => void;
  onUpdateItem: (itemId: string, patch: Partial<QuoteItem>) => void;
  onRemoveItem: (itemId: string) => void;
  itemsError?: string;
  itemErrors: Record<string, QuoteItemError>;
}

function ItemError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
      {message}
    </span>
  );
}

export default function QuoteLineItemsEditor({
  items,
  products,
  services,
  selectedProductId,
  onSelectProductId,
  selectedServiceId,
  onSelectServiceId,
  onAddProduct,
  onAddService,
  onAddCustom,
  onUpdateItem,
  onRemoveItem,
  itemsError,
  itemErrors,
}: QuoteLineItemsEditorProps) {
  return (
    <div data-card className="t-card p-6 space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="text-[16px] font-semibold text-(--t-text)">
          Ítems del presupuesto
        </h2>
        <button
          type="button"
          onClick={onAddCustom}
          className="t-btn-sm self-start sm:self-auto"
        >
          <FiPlus className="size-3.5" />
          Ítem personalizado
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex gap-2">
          <select
            aria-label="Agregar producto del catálogo"
            value={selectedProductId}
            onChange={(e) => onSelectProductId(e.target.value)}
            className="t-select custom-select flex-1 min-w-0"
          >
            <option value="">Agregar producto…</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatCurrency(moneyToNumber(p.price))})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onAddProduct}
            disabled={!selectedProductId}
            className="t-btn shrink-0 disabled:opacity-40"
          >
            Sumar
          </button>
        </div>

        <div className="flex gap-2">
          <select
            aria-label="Agregar servicio del catálogo"
            value={selectedServiceId}
            onChange={(e) => onSelectServiceId(e.target.value)}
            className="t-select custom-select flex-1 min-w-0"
          >
            <option value="">Agregar servicio…</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onAddService}
            disabled={!selectedServiceId}
            className="t-btn shrink-0 disabled:opacity-40"
          >
            Sumar
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div
          className={`rounded-2xl bg-(--t-card-2) p-6 text-center text-[13px] ${
            itemsError
              ? "ring-1 ring-(--t-bad) text-(--t-bad)"
              : "text-(--t-muted)"
          }`}
        >
          {itemsError ||
            "Seleccioná un producto o servicio arriba, o agregá un ítem personalizado."}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const rowErr = itemErrors[item.id];
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-(--t-card-2) p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      aria-label="Nombre del ítem"
                      placeholder="Nombre del ítem"
                      value={item.name}
                      onChange={(e) =>
                        onUpdateItem(item.id, { name: e.target.value })
                      }
                      aria-invalid={Boolean(rowErr?.name)}
                      className="t-input w-full"
                    />
                    <ItemError message={rowErr?.name} />
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="rounded-[10px] flex items-center justify-center text-(--t-bad) size-9 shrink-0 hover:bg-(--t-bad-soft)"
                    aria-label="Quitar ítem"
                  >
                    <FiTrash2 className="size-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_92px_148px] items-start">
                  <div>
                    <label
                      htmlFor={`item-desc-${item.id}`}
                      className="t-field-label"
                    >
                      <span>Detalle</span>
                      <span className="t-field-optional">Opcional</span>
                    </label>
                    <input
                      id={`item-desc-${item.id}`}
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        onUpdateItem(item.id, { description: e.target.value })
                      }
                      className="t-input w-full"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`item-qty-${item.id}`}
                      className="t-field-label"
                    >
                      Cant.
                    </label>
                    <input
                      id={`item-qty-${item.id}`}
                      type="number"
                      min={1}
                      step={1}
                      aria-label="Cantidad"
                      value={item.quantity}
                      onChange={(e) => {
                        const parsed = Number.parseInt(
                          e.target.value || "0",
                          10,
                        );
                        onUpdateItem(item.id, {
                          quantity: Number.isNaN(parsed) ? 0 : parsed,
                        });
                      }}
                      aria-invalid={Boolean(rowErr?.quantity)}
                      className="t-input w-full"
                    />
                    <ItemError message={rowErr?.quantity} />
                  </div>
                  <div>
                    <label
                      htmlFor={`item-price-${item.id}`}
                      className="t-field-label"
                    >
                      Precio unitario
                    </label>
                    <div className="t-input-group">
                      <span className="t-input-affix" aria-hidden="true">
                        $
                      </span>
                      <input
                        id={`item-price-${item.id}`}
                        type="number"
                        min={0}
                        step="0.01"
                        aria-label="Precio unitario"
                        value={item.unitPrice}
                        onChange={(e) => {
                          const parsed = Number.parseFloat(
                            e.target.value || "0",
                          );
                          onUpdateItem(item.id, {
                            unitPrice: Number.isNaN(parsed) ? 0 : parsed,
                          });
                        }}
                        aria-invalid={Boolean(rowErr?.unitPrice)}
                        className="t-input-group-field"
                      />
                    </div>
                    <ItemError message={rowErr?.unitPrice} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
