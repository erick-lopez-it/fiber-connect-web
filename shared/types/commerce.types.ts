import type { MoneyValue } from "@/shared/utils/money";

export interface CatalogProduct {
  id: string;
  sku?: string | null;
  category?: string | null;
  name: string;
  description?: string;
  price: MoneyValue;
  stock: number;
  isActive: boolean;
  imageUrl?: string | null;
}

export interface CartLineItem {
  productId: string;
  quantity: number;
}

export interface CheckoutItem {
  product: CatalogProduct;
  quantity: number;
}
