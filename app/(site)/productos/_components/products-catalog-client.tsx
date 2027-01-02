"use client";

import { useCart } from "@/features/cart/hooks/use-cart";
import ProductsShowcase from "@/features/products/components/products-showcase";
import type { Product } from "@/features/products/products.types";

interface ProductsCatalogClientProps {
  initialProducts?: Product[];
  initialCategories?: string[];
}

export default function ProductsCatalogClient({
  initialProducts,
  initialCategories,
}: ProductsCatalogClientProps) {
  const addToCart = useCart((state) => state.addToCart);
  const cartHydrated = useCart((state) => state.hydrated);

  return (
    <ProductsShowcase
      initialProducts={initialProducts}
      initialCategories={initialCategories}
      onAddToCart={addToCart}
      cartHydrated={cartHydrated}
    />
  );
}
