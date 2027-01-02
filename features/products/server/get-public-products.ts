import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { API_CONFIG } from "@/shared/config/api.config";
import { readPublicCollection } from "@/shared/server/read-public-collection";
import { productResponseSchema } from "../products.schemas";
import type { Product } from "../products.types";

export async function getPublicProducts(): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");
  return readPublicCollection<Product>(
    `${API_CONFIG.ENDPOINTS.PRODUCTS}?limit=100`,
    productResponseSchema,
  );
}
