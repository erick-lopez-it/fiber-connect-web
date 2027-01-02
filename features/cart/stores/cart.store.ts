import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import type { CatalogProduct } from "@/shared/types/commerce.types";
import type { CartLine, CartState } from "../cart.types";

export const CART_STORAGE_KEY = "fiber-connect-cart";
export const MAX_CART_LINES = 20;
export const MAX_CART_QUANTITY = 999;
const MAX_STORAGE_LENGTH = 32_768;
const PRODUCT_ID = /^[A-Za-z0-9_-]{1,191}$/;

export function getCartProduct(
  products: Record<string, CatalogProduct>,
  productId: string,
): CatalogProduct | undefined {
  return Object.hasOwn(products, productId) ? products[productId] : undefined;
}

export function sanitizeCartLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const lines: CartLine[] = [];
  for (const line of value.slice(0, MAX_CART_LINES)) {
    if (!line || typeof line !== "object") continue;
    const { productId, quantity } = line as Record<string, unknown>;
    if (
      typeof productId !== "string" ||
      !PRODUCT_ID.test(productId) ||
      seen.has(productId)
    )
      continue;
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_CART_QUANTITY
    )
      continue;
    seen.add(productId);
    lines.push({ productId, quantity });
  }
  return lines;
}

function safeStorage(storage?: StateStorage): StateStorage {
  const target = () =>
    storage ??
    (typeof window === "undefined" ? undefined : window.localStorage);
  return {
    getItem(name) {
      try {
        const value = target()?.getItem(name);
        if (typeof value !== "string" || value.length > MAX_STORAGE_LENGTH)
          return null;
        return value;
      } catch {
        return null;
      }
    },
    setItem(name, value) {
      try {
        void target()?.setItem(name, value);
      } catch {}
    },
    removeItem(name) {
      try {
        void target()?.removeItem(name);
      } catch {}
    },
  };
}

export function createCartStore(storage?: StateStorage) {
  return createStore<CartState>()(
    persist(
      (set, get) => ({
        lines: [],
        products: {},
        hydrated: false,
        catalogStatus: "idle",
        notice: null,
        addToCart(product, quantity = 1) {
          const state = get();
          if (
            !state.hydrated ||
            state.catalogStatus === "loading" ||
            !product.isActive ||
            !PRODUCT_ID.test(product.id)
          )
            return false;
          if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !Number.isInteger(product.stock) ||
            product.stock < 1
          )
            return false;
          const existing = state.lines.find(
            (line) => line.productId === product.id,
          );
          const nextQuantity = (existing?.quantity ?? 0) + quantity;
          if (
            nextQuantity > Math.min(product.stock, MAX_CART_QUANTITY) ||
            (!existing && state.lines.length >= MAX_CART_LINES)
          )
            return false;
          set({
            lines: existing
              ? state.lines.map((line) =>
                  line.productId === product.id
                    ? { ...line, quantity: nextQuantity }
                    : line,
                )
              : [...state.lines, { productId: product.id, quantity }],
            products: { ...state.products, [product.id]: product },
          });
          return true;
        },
        removeFromCart(productId) {
          set((state) => ({
            lines: state.lines.filter((line) => line.productId !== productId),
          }));
        },
        updateQuantity(productId, quantity) {
          if (!Number.isInteger(quantity)) return;
          if (quantity <= 0) return get().removeFromCart(productId);
          const product = getCartProduct(get().products, productId);
          if (!product || quantity > Math.min(product.stock, MAX_CART_QUANTITY))
            return;
          set((state) => ({
            lines: state.lines.map((line) =>
              line.productId === productId ? { ...line, quantity } : line,
            ),
          }));
        },
        clearCart() {
          set({ lines: [], products: {}, notice: null });
        },
        finishHydration() {
          set({ hydrated: true });
        },
        beginCatalogRefresh() {
          set({ catalogStatus: "loading" });
        },
        failCatalogRefresh() {
          set({ catalogStatus: "error" });
        },
        reconcileProducts(products, unavailableIds) {
          set((state) => {
            const snapshots = { ...state.products };
            const unavailable = new Set(unavailableIds);
            for (const product of products) {
              if (!product.isActive || product.stock < 1)
                unavailable.add(product.id);
              else snapshots[product.id] = product;
            }
            let changed = false;
            const lines = state.lines.flatMap((line) => {
              if (unavailable.has(line.productId)) {
                changed = true;
                return [];
              }
              const product = getCartProduct(snapshots, line.productId);
              const quantity = product
                ? Math.min(line.quantity, product.stock, MAX_CART_QUANTITY)
                : line.quantity;
              if (quantity !== line.quantity) changed = true;
              return [{ ...line, quantity }];
            });
            return {
              lines,
              products: snapshots,
              catalogStatus: "ready",
              notice: changed
                ? "Actualizamos el carrito según la disponibilidad actual."
                : null,
            };
          });
        },
      }),
      {
        name: CART_STORAGE_KEY,
        storage: createJSONStorage(() => safeStorage(storage)),
        skipHydration: true,
        version: 1,
        partialize: (state) => ({ lines: state.lines }),
        migrate: (value, version) => ({
          lines:
            version === 0
              ? sanitizeCartLines((value as { lines?: unknown } | null)?.lines)
              : [],
        }),
        merge: (persisted, current) => ({
          ...current,
          lines: sanitizeCartLines(
            (persisted as { lines?: unknown } | null)?.lines,
          ),
        }),
      },
    ),
  );
}

export type CartStore = ReturnType<typeof createCartStore>;
