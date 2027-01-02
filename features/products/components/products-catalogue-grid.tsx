"use client";

import { FiEdit, FiMinus, FiPackage, FiPlus, FiTrash2 } from "react-icons/fi";
import type { Product } from "@/features/products/products.types";
import { getStockStatus } from "@/features/products/products-stock.utils";
import { moneyToNumber } from "@/shared/utils/money";

export interface ProductsCatalogueGridProps {
  products: Product[];
  searchTerm: string;
  canManage: boolean;
  lowStockThreshold: number;
  selectedIds: Set<string>;
  updatingStockId: string | null;
  onToggleSelect: (id: string) => void;
  onQuickStock: (product: Product, delta: number) => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
}

export function ProductsCatalogueGrid({
  products,
  searchTerm,
  canManage,
  lowStockThreshold,
  selectedIds,
  updatingStockId,
  onToggleSelect,
  onQuickStock,
  onEdit,
  onDelete,
}: ProductsCatalogueGridProps) {
  if (products.length === 0) {
    return (
      <div className="t-card rounded-[22px] p-12 text-center text-(--t-muted)">
        {searchTerm
          ? "No se encontraron productos"
          : "No hay productos en esta vista"}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => {
        const stockStatus = getStockStatus(product.stock, lowStockThreshold);

        return (
          <div
            key={product.id}
            data-card
            data-lift
            className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-3.5 min-w-0"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {canManage && (
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      onChange={() => onToggleSelect(product.id)}
                      aria-label={`Seleccionar ${product.name}`}
                      className="size-4 rounded accent-(--t-primary) cursor-pointer"
                    />
                  )}
                  <span className="t-disc">
                    <FiPackage className="size-4" />
                  </span>
                </div>
                <span
                  className={`t-pill t-pill-dot tabular-nums ${stockStatus.pillClass}`}
                >
                  {product.stock === 0
                    ? "Sin stock"
                    : `${stockStatus.label} · ${product.stock}`}
                </span>
              </div>

              <div>
                <h3 className="text-[15px] font-semibold text-(--t-text) line-clamp-1">
                  {product.name}
                </h3>
                <p className="text-[12.5px] text-(--t-muted) line-clamp-2 mt-1 min-h-9">
                  {product.description || "Sin descripción"}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1 gap-2">
                <span className="text-[18px] font-semibold tracking-[-0.02em] text-(--t-text) tabular-nums">
                  $
                  {moneyToNumber(product.price).toLocaleString("es-AR", {
                    minimumFractionDigits: 2,
                  })}
                </span>
                <span
                  className={`t-pill t-pill-dot ${
                    product.isActive ? "t-pill-good" : "t-pill-neutral"
                  }`}
                >
                  {product.isActive ? "Activo" : "Inactivo"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-(--t-line) flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-(--t-muted) truncate">
                {product.category || product.sku || "Catálogo"}
              </span>
              {canManage && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={
                      updatingStockId === product.id || product.stock === 0
                    }
                    onClick={() => onQuickStock(product, -1)}
                    className="rounded-lg bg-(--t-card-2) text-(--t-text) flex items-center justify-center size-7 cursor-pointer disabled:opacity-40 hover:bg-(--t-well)"
                    aria-label={`Restar stock de ${product.name}`}
                  >
                    <FiMinus className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={updatingStockId === product.id}
                    onClick={() => onQuickStock(product, 1)}
                    className="rounded-lg bg-(--t-card-2) text-(--t-text) flex items-center justify-center size-7 cursor-pointer disabled:opacity-40 hover:bg-(--t-well)"
                    aria-label={`Sumar stock de ${product.name}`}
                  >
                    <FiPlus className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="rounded-[9px] flex items-center justify-center text-(--t-muted) size-8 hover:text-(--t-text) hover:bg-(--t-card-2)"
                    aria-label={`Editar ${product.name}`}
                  >
                    <FiEdit className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(product.id)}
                    className="rounded-[9px] flex items-center justify-center text-(--t-bad) size-8 hover:bg-(--t-bad-soft)"
                    aria-label={`Eliminar ${product.name}`}
                  >
                    <FiTrash2 className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
