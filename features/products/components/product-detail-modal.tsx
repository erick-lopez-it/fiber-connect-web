"use client";

import Image from "next/image";
import { useId } from "react";
import { FiX } from "react-icons/fi";
import { TbShoppingCartCheck, TbShoppingCartPlus } from "react-icons/tb";
import type { Product } from "@/features/products/products.types";
import { resolveApiAssetUrl } from "@/shared/config/api.config";
import ModalDialog from "@/shared/ui/modal-dialog";
import type { MoneyValue } from "@/shared/utils/money";

interface ProductDetailModalProps {
  isOpen: boolean;
  selectedProduct: Product | null;
  addedToCart: { [key: string]: boolean };
  onClose: () => void;
  onAddToCart: (product: Product) => boolean;
  formatPrice: (price: MoneyValue) => string;
}

export default function ProductDetailModal({
  isOpen,
  selectedProduct,
  addedToCart,
  onClose,
  onAddToCart,
  formatPrice,
}: ProductDetailModalProps) {
  const titleId = useId();
  const resolvedSrc = selectedProduct?.imageUrl
    ? resolveApiAssetUrl(selectedProduct.imageUrl)
    : "";

  const handleAddToCartAndClose = () => {
    if (!selectedProduct) return;
    if (onAddToCart(selectedProduct)) {
      onClose();
    }
  };

  return (
    <ModalDialog
      isOpen={Boolean(isOpen && selectedProduct)}
      onClose={onClose}
      ariaLabelledBy={titleId}
      className="w-full max-w-2xl lg:max-w-xl xl:max-w-lg"
    >
      {selectedProduct && (
        <div className="product-modal-enter rounded-lg sm:rounded-xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto shadow-xl border bg-(--background-secondary) border-(--border-color)">
          <div className="flex items-center justify-between p-2.5 sm:p-3 lg:p-4 border-b shrink-0 border-(--border-color) bg-(--background-secondary)">
            <h3
              id={titleId}
              className="text-sm sm:text-base lg:text-lg font-semibold pr-2 text-(--text)"
            >
              {selectedProduct.name}
            </h3>
            <button
              type="button"
              aria-label="Cerrar detalles del producto"
              onClick={onClose}
              className="p-1 sm:p-1.5 rounded-lg transition-colors shrink-0 text-(--text-secondary) hover:text-(--text) hover:bg-(--hover-bg)"
            >
              <FiX className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          <div className="p-2.5 sm:p-3 lg:p-4 space-y-2.5 sm:space-y-3 lg:space-y-4">
            <div className="relative aspect-4/3 rounded-lg sm:rounded-xl overflow-hidden border bg-(--background) border-(--border-color)">
              {resolvedSrc ? (
                <Image
                  src={resolvedSrc}
                  alt={selectedProduct.name}
                  fill
                  className="object-contain"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 768px"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center opacity-70 text-(--text-secondary)">
                  <span className="text-xs sm:text-sm lg:text-base">
                    Sin imagen
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2 sm:space-y-2.5 lg:space-y-3">
              <div>
                <h4 className="text-xs sm:text-sm lg:text-base font-bold mb-1 sm:mb-1.5 text-(--text)">
                  Descripción
                </h4>
                <p className="text-xs sm:text-sm leading-relaxed text-(--text-secondary)">
                  {selectedProduct.description}
                </p>
              </div>

              <div className="rounded-lg p-2 sm:p-2.5 lg:p-3 space-y-1.5 sm:space-y-2 bg-(--icon-bg)">
                <div className="flex justify-between items-center">
                  <div className="text-xs sm:text-sm font-medium text-(--text-secondary)">
                    Disponibles:
                  </div>
                  <div className="text-xs sm:text-sm lg:text-base font-bold text-(--text)">
                    {selectedProduct.stock} unidades
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="text-xs sm:text-sm font-medium text-(--text-secondary)">
                    Precio unitario:
                  </div>
                  <div className="text-base sm:text-lg lg:text-xl font-bold text-(--primary)">
                    ${formatPrice(selectedProduct.price)}
                  </div>
                </div>
              </div>

              {selectedProduct.stock > 0 && (
                <div className="pt-2 sm:pt-3">
                  <button
                    type="button"
                    onClick={handleAddToCartAndClose}
                    disabled={
                      selectedProduct.stock === 0 ||
                      addedToCart[selectedProduct.id]
                    }
                    className={`w-full py-2 sm:py-2.5 lg:py-3 rounded-lg font-semibold text-xs sm:text-sm lg:text-base transition-all duration-200 flex items-center justify-center gap-1.5 sm:gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-white ${
                      addedToCart[selectedProduct.id]
                        ? "bg-(--success)"
                        : "bg-(--primary)"
                    }`}
                  >
                    {addedToCart[selectedProduct.id] ? (
                      <>
                        <TbShoppingCartCheck className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                        <span className="text-xs sm:text-sm font-semibold">
                          Agregado
                        </span>
                      </>
                    ) : (
                      <>
                        <TbShoppingCartPlus className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
                        <span className="text-xs sm:text-sm font-semibold">
                          Agregar
                        </span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {selectedProduct.stock === 0 && (
                <div className="text-center py-4 sm:py-6 lg:py-8 rounded-lg border bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800">
                  <p className="text-base sm:text-lg lg:text-xl font-bold text-red-700 dark:text-red-400 mb-1.5 sm:mb-2">
                    Producto sin stock
                  </p>
                  <p className="text-xs sm:text-sm lg:text-base text-red-600 dark:text-red-300">
                    Este producto no está disponible actualmente. Vuelve a
                    consultar más tarde.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
