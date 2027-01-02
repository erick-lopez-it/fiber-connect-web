import type { MoneyValue } from "@/shared/utils/money";

export interface Product {
  id: string;
  sku?: string | null;
  category?: string | null;
  name: string;
  description: string;
  price: MoneyValue;
  stock: number;
  isActive: boolean;
  imageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}
