"use client";

import { createContext, type ReactNode, useEffect, useState } from "react";
import { type CartStore, createCartStore } from "../stores/cart.store";

export const CartStoreContext = createContext<CartStore | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createCartStore());
  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        await store.persist.rehydrate();
      } catch {
      } finally {
        if (mounted) {
          store.getState().finishHydration();
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [store]);
  return <CartStoreContext value={store}>{children}</CartStoreContext>;
}
