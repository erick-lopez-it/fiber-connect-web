"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useId, useState } from "react";
import { FiArrowRight, FiMinus, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { TbShoppingCartX } from "react-icons/tb";
import { resolveApiAssetUrl } from "@/shared/config/api.config";
import type { CheckoutItem } from "@/shared/types/commerce.types";
import ModalDialog from "@/shared/ui/modal-dialog";
import { formatPrice } from "@/shared/utils/formatters";
import { moneyToNumber } from "@/shared/utils/money";
import { useCart, useCartItems, useCartStore } from "../hooks/use-cart";
import { refreshCartCatalog } from "../services/cart-catalog.service";

export interface CartCheckoutSlotProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CheckoutItem[];
  onOrderComplete: () => void;
  onBackToCart: () => void;
}

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen?: () => void;
  renderCheckout?: (props: CartCheckoutSlotProps) => ReactNode;
}

export default function CartModal({
  isOpen,
  onClose,
  onOpen,
  renderCheckout,
}: CartModalProps) {
  const titleId = useId();
  const store = useCartStore();
  const items = useCartItems();
  const removeFromCart = useCart((state) => state.removeFromCart);
  const updateQuantity = useCart((state) => state.updateQuantity);
  const clearCart = useCart((state) => state.clearCart);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [isConfirmingErrorClear, setIsConfirmingErrorClear] = useState(false);
  const hydrated = useCart((state) => state.hydrated);
  const catalogStatus = useCart((state) => state.catalogStatus);
  const notice = useCart((state) => state.notice);
  const itemCount = useCart((state) =>
    state.lines.reduce((count, line) => count + line.quantity, 0),
  );
  const total = items.reduce(
    (sum, item) => sum + moneyToNumber(item.product.price) * item.quantity,
    0,
  );
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const isCatalogPending = itemCount > 0 && catalogStatus === "idle";

  useEffect(() => {
    if (isOpen && hydrated) {
      void refreshCartCatalog(store);
    }
  }, [isOpen, hydrated, store]);

  const handleCheckout = async () => {
    if (
      !hydrated ||
      !(await refreshCartCatalog(store)) ||
      store.getState().lines.length === 0
    )
      return;
    setIsCheckoutOpen(true);
    onClose();
  };

  const handleCheckoutClose = () => {
    setIsCheckoutOpen(false);
  };

  return (
    <>
      <ModalDialog
        isOpen={isOpen}
        onClose={onClose}
        variant="drawer"
        className="fc-cart-drawer"
        ariaLabelledBy={titleId}
      >
        <aside
          data-modal="true"
          className="flex h-full w-full flex-col overflow-hidden rounded-[28px] bg-(--background-secondary) shadow-[0_28px_50px_-26px_rgba(17,24,39,0.38)] ring-1 ring-inset ring-(--border-color) dark:shadow-[0_28px_50px_-26px_rgba(0,0,0,0.75)]"
        >
          <header className="flex items-center justify-between px-5 pt-5 pb-4 sm:px-6 sm:pt-6 shrink-0">
            <h2
              id={titleId}
              className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-(--text)"
            >
              Carrito{" "}
              <span className="font-normal text-(--text-secondary)">
                ({itemCount})
              </span>
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="grid size-11 place-items-center rounded-full bg-(--background) text-(--text) transition-colors duration-150 hover:bg-(--hover-bg)"
              aria-label="Cerrar carrito"
            >
              <FiX className="size-5" aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6">
            {(!hydrated || catalogStatus === "loading" || isCatalogPending) && (
              <p
                role="status"
                className="mb-3 text-xs font-medium text-(--text-secondary)"
              >
                Actualizando carrito…
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="mb-3 rounded-2xl bg-(--background) px-3.5 py-2.5 text-xs text-(--text-secondary)"
              >
                {notice}
              </p>
            )}
            {catalogStatus === "error" && (
              <div
                role="alert"
                className="mb-4 space-y-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <p>
                  No pudimos actualizar los productos. Tu selección sigue
                  guardada.
                </p>
                <div className="flex flex-wrap items-center gap-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setIsConfirmingErrorClear(false);
                      void refreshCartCatalog(store);
                    }}
                    className="underline underline-offset-4"
                  >
                    Reintentar
                  </button>
                  {isConfirmingErrorClear ? (
                    <span className="inline-flex items-center gap-2">
                      <span>¿Confirmar vaciado?</span>
                      <button
                        type="button"
                        onClick={() => {
                          clearCart();
                          setIsConfirmingClear(false);
                          setIsConfirmingErrorClear(false);
                        }}
                        className="underline underline-offset-4"
                      >
                        Sí, vaciar
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsConfirmingErrorClear(false)}
                        className="underline underline-offset-4 font-normal"
                      >
                        Cancelar
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsConfirmingErrorClear(true)}
                      className="underline underline-offset-4"
                    >
                      Vaciar carrito
                    </button>
                  )}
                </div>
              </div>
            )}
            {items.length === 0 &&
            itemCount === 0 &&
            hydrated &&
            catalogStatus !== "loading" &&
            catalogStatus !== "error" ? (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                <div className="mb-4 grid size-18 place-items-center rounded-full bg-(--background) text-(--text-secondary)">
                  <TbShoppingCartX className="size-8" aria-hidden="true" />
                </div>
                <p className="font-display text-lg font-semibold text-(--text)">
                  Tu carrito está vacío
                </p>
                <p className="mt-1 text-sm text-(--text-secondary)">
                  Agrega productos para comenzar
                </p>
              </div>
            ) : (
              <ul className="space-y-3 pb-4">
                {items.map((item) => {
                  const resolvedSrc = item.product.imageUrl
                    ? resolveApiAssetUrl(item.product.imageUrl)
                    : "";
                  return (
                    <li
                      key={item.product.id}
                      className="flex gap-3 rounded-2xl bg-(--background) p-3"
                    >
                      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-(--background-secondary) ring-1 ring-(--border-color) flex items-center justify-center">
                        {resolvedSrc ? (
                          <Image
                            src={resolvedSrc}
                            alt={item.product.name}
                            fill
                            className="object-contain p-1"
                            sizes="80px"
                          />
                        ) : (
                          <div className="flex size-full flex-col items-center justify-center gap-0.5">
                            <span className="text-lg font-bold leading-none text-(--text-secondary)">
                              ?
                            </span>
                            <span className="text-[8px] leading-tight text-(--text-secondary)">
                              Sin img
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm/snug font-semibold text-(--text) line-clamp-2">
                            {item.product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product.id)}
                            aria-label={`Eliminar ${item.product.name} del carrito`}
                            className="grid size-10 shrink-0 place-items-center rounded-full text-(--text-secondary) transition-colors hover:bg-(--background-secondary) hover:text-(--error)"
                          >
                            <FiTrash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-full bg-(--background-secondary) ring-1 ring-(--border-color)">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.product.id,
                                  item.quantity - 1,
                                )
                              }
                              className="grid size-10 place-items-center rounded-full text-(--text) transition-colors hover:bg-(--hover-bg)"
                              aria-label={`Disminuir cantidad de ${item.product.name}`}
                            >
                              <FiMinus
                                className="size-3.5"
                                strokeWidth={2.5}
                                aria-hidden="true"
                              />
                            </button>
                            <span className="min-w-7 text-center text-xs font-semibold tabular-nums text-(--text)">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.product.id,
                                  item.quantity + 1,
                                )
                              }
                              disabled={item.quantity >= item.product.stock}
                              className="grid size-10 place-items-center rounded-full text-(--text) transition-colors hover:bg-(--hover-bg) disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label={`Aumentar cantidad de ${item.product.name}`}
                            >
                              <FiPlus
                                className="size-3.5"
                                strokeWidth={2.5}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          <p className="text-sm font-bold tabular-nums text-(--primary)">
                            $
                            {formatPrice(
                              moneyToNumber(item.product.price) * item.quantity,
                            )}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {items.length > 0 && (
            <footer className="shrink-0 space-y-3 border-t border-(--border-color) p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-(--text-secondary)">
                  Total
                </span>
                <span className="font-display text-2xl font-bold tracking-tight tabular-nums text-(--text)">
                  ${formatPrice(total)}
                </span>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={
                    !hydrated || catalogStatus === "loading" || isCatalogPending
                  }
                  className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(--primary) px-6 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-(--primary-hover) disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Completar orden</span>
                  <FiArrowRight
                    className="size-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>
                {isConfirmingClear ? (
                  <fieldset className="grid grid-cols-2 gap-2">
                    <legend className="sr-only">
                      Confirmar vaciado del carrito
                    </legend>
                    <button
                      type="button"
                      onClick={() => {
                        clearCart();
                        setIsConfirmingClear(false);
                      }}
                      className="inline-flex h-10 w-full items-center justify-center rounded-full bg-(--primary) px-4 text-xs font-semibold text-white transition-colors hover:bg-(--primary-hover)"
                    >
                      Sí, vaciar
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingClear(false)}
                      className="inline-flex h-10 w-full items-center justify-center rounded-full border border-(--border-color) bg-transparent px-4 text-xs font-semibold text-(--text) transition-colors hover:bg-(--hover-bg)"
                    >
                      Cancelar
                    </button>
                  </fieldset>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsConfirmingClear(true)}
                    className="inline-flex h-10 w-full items-center justify-center rounded-full border border-(--border-color) bg-transparent px-5 text-xs font-semibold text-(--text-secondary) transition-colors hover:bg-(--hover-bg) hover:text-(--text)"
                  >
                    Vaciar carrito
                  </button>
                )}
              </div>
            </footer>
          )}
        </aside>
      </ModalDialog>

      {renderCheckout?.({
        isOpen: isCheckoutOpen,
        onClose: handleCheckoutClose,
        cart: items,
        onOrderComplete: () => {
          clearCart();
        },
        onBackToCart: () => {
          setIsCheckoutOpen(false);
          if (onOpen) {
            setTimeout(() => {
              onOpen();
            }, 100);
          }
        },
      })}
    </>
  );
}
