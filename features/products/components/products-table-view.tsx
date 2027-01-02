"use client";

import { FiEdit, FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import type { Product } from "@/features/products/products.types";
import { getStockStatus } from "@/features/products/products-stock.utils";
import { moneyToNumber } from "@/shared/utils/money";

export interface ProductsTableViewProps {
  products: Product[];
  searchTerm: string;
  canManage: boolean;
  lowStockThreshold: number;
  selectedIds: Set<string>;
  allVisibleSelected: boolean;
  updatingStockId: string | null;
  onToggleSelectAll: () => void;
  onToggleSelect: (id: string) => void;
  onQuickStock: (product: Product, delta: number) => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
}

export function ProductsTableView({
  products,
  searchTerm,
  canManage,
  lowStockThreshold,
  selectedIds,
  allVisibleSelected,
  updatingStockId,
  onToggleSelectAll,
  onToggleSelect,
  onQuickStock,
  onEdit,
  onDelete,
}: ProductsTableViewProps) {
  return (
    <div data-card className="t-card rounded-[22px] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="t-table">
          <thead>
            <tr>
              {canManage && (
                <th className="w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={onToggleSelectAll}
                    aria-label="Seleccionar todos los productos"
                    className="size-4 rounded accent-(--t-primary) cursor-pointer"
                  />
                </th>
              )}
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Estado</th>
              {canManage && <th className="text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td
                  colSpan={canManage ? 7 : 5}
                  className="py-12 text-center text-(--t-muted)"
                >
                  {searchTerm
                    ? "No se encontraron productos"
                    : "No hay productos registrados"}
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const stockStatus = getStockStatus(
                  product.stock,
                  lowStockThreshold,
                );
                return (
                  <tr key={product.id}>
                    {canManage && (
                      <td className="w-10">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(product.id)}
                          onChange={() => onToggleSelect(product.id)}
                          aria-label={`Seleccionar ${product.name}`}
                          className="size-4 rounded accent-(--t-primary) cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="font-semibold text-(--t-text)">
                      {product.name}
                    </td>
                    <td className="text-(--t-muted) max-w-md truncate">
                      {product.description || "-"}
                    </td>
                    <td className="font-semibold text-(--t-text) tabular-nums">
                      $
                      {moneyToNumber(product.price).toLocaleString("es-AR", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        {canManage && (
                          <button
                            type="button"
                            disabled={
                              updatingStockId === product.id ||
                              product.stock === 0
                            }
                            onClick={() => onQuickStock(product, -1)}
                            className="rounded-lg bg-(--t-card-2) text-(--t-text) flex items-center justify-center size-6.5 cursor-pointer disabled:opacity-40 hover:bg-(--t-well)"
                            aria-label={`Restar stock de ${product.name}`}
                          >
                            <FiMinus className="size-3" />
                          </button>
                        )}
                        <span
                          className={`t-pill t-pill-dot tabular-nums ${stockStatus.pillClass}`}
                        >
                          {product.stock} · {stockStatus.label}
                        </span>
                        {canManage && (
                          <button
                            type="button"
                            disabled={updatingStockId === product.id}
                            onClick={() => onQuickStock(product, 1)}
                            className="rounded-lg bg-(--t-card-2) text-(--t-text) flex items-center justify-center size-6.5 cursor-pointer disabled:opacity-40 hover:bg-(--t-well)"
                            aria-label={`Sumar stock de ${product.name}`}
                          >
                            <FiPlus className="size-3" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`t-pill t-pill-dot ${
                          product.isActive ? "t-pill-good" : "t-pill-neutral"
                        }`}
                      >
                        {product.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(product)}
                            className="rounded-[9px] flex items-center justify-center text-(--t-muted) transition-colors size-8 hover:text-(--t-text) hover:bg-(--t-well)"
                            title="Editar"
                            aria-label={`Editar ${product.name}`}
                          >
                            <FiEdit className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(product.id)}
                            className="rounded-[9px] flex items-center justify-center text-(--t-bad) transition-colors size-8 hover:bg-(--t-bad-soft)"
                            title="Eliminar"
                            aria-label={`Eliminar ${product.name}`}
                          >
                            <FiTrash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
