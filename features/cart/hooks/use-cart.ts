"use client";

import { use, useMemo } from "react";
import { useStore } from "zustand";
import type { CartItem, CartState } from "../cart.types";
import { CartStoreContext } from "../context/cart-provider";
import { getCartProduct } from "../stores/cart.store";

export function useCartStore() {
  const store = use(CartStoreContext);
  if (!store) throw new Error("useCart debe usarse dentro de CartProvider");
  return store;
}

export function useCart<T>(selector: (state: CartState) => T): T {
  return useStore(useCartStore(), selector);
}

export function useCartItems(): CartItem[] {
  const lines = useCart((state) => state.lines);
  const products = useCart((state) => state.products);
  return useMemo(
    () =>
      lines.flatMap((line) => {
        const product = getCartProduct(products, line.productId);
        return product ? [{ product, quantity: line.quantity }] : [];
      }),
    [lines, products],
  );
}
