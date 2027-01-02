import type {
  CartLineItem,
  CatalogProduct,
  CheckoutItem,
} from "@/shared/types/commerce.types";

export type CartLine = CartLineItem;
export type CartItem = CheckoutItem;

export interface CartState {
  lines: CartLine[];
  products: Record<string, CatalogProduct>;
  hydrated: boolean;
  catalogStatus: "idle" | "loading" | "ready" | "error";
  notice: string | null;
  addToCart: (product: CatalogProduct, quantity?: number) => boolean;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  finishHydration: () => void;
  beginCatalogRefresh: () => void;
  failCatalogRefresh: () => void;
  reconcileProducts: (
    products: CatalogProduct[],
    unavailableIds: string[],
  ) => void;
}
