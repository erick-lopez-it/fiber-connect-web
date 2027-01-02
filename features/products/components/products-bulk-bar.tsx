"use client";

import { FiPercent, FiX } from "react-icons/fi";

export interface ProductsBulkBarProps {
  selectedCount: number;
  disabled: boolean;
  onOpenPriceModal: () => void;
  onRequestToggleActive: (nextActive: boolean) => void;
  onClearSelection: () => void;
}

export function ProductsBulkBar({
  selectedCount,
  disabled,
  onOpenPriceModal,
  onRequestToggleActive,
  onClearSelection,
}: ProductsBulkBarProps) {
  if (selectedCount === 0) return null;

  return (
    <section className="fc-bulk-bar" aria-label="Acciones masivas de productos">
      <span className="t-pill bg-(--t-primary) text-(--t-on-primary)">
        {selectedCount} {selectedCount === 1 ? "seleccionado" : "seleccionados"}
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={onOpenPriceModal}
        className="t-btn-sm disabled:opacity-50"
      >
        <FiPercent className="size-3.5" />
        Ajustar precios
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onRequestToggleActive(true)}
        className="t-btn-sm disabled:opacity-50"
      >
        Activar
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onRequestToggleActive(false)}
        className="t-btn-sm disabled:opacity-50"
      >
        Desactivar
      </button>
      <button
        type="button"
        onClick={onClearSelection}
        aria-label="Limpiar selección"
        className="rounded-lg flex items-center justify-center size-7 text-(--t-side-dim) hover:text-(--t-side-text)"
      >
        <FiX className="size-4" />
      </button>
    </section>
  );
}
