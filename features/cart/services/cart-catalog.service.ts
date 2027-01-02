import { API_CONFIG } from "@/shared/config/api.config";
import type { CatalogProduct } from "@/shared/types/commerce.types";
import {
  ApiError,
  apiClient,
  apiClientWithMeta,
} from "@/shared/utils/api-client";
import type { CartStore } from "../stores/cart.store";

const BULK_REFRESH_THRESHOLD = 3;
const requests = new WeakMap<CartStore, Promise<boolean>>();

function isValidCatalogProduct(
  product: CatalogProduct | undefined,
  expectedId?: string,
): product is CatalogProduct {
  if (!product) return false;
  if (expectedId && product.id !== expectedId) return false;
  return (
    typeof product.id === "string" &&
    Number.isInteger(product.stock) &&
    product.stock >= 0 &&
    typeof product.isActive === "boolean" &&
    Number.isFinite(Number(product.price)) &&
    Number(product.price) >= 0 &&
    typeof product.name === "string"
  );
}

async function fetchSingleProduct(
  id: string,
  products: CatalogProduct[],
  unavailable: string[],
): Promise<void> {
  try {
    const product = await apiClient<CatalogProduct>(
      `${API_CONFIG.ENDPOINTS.PRODUCTS}/${id}`,
      { credentials: "omit", skipAuthRefresh: true },
    );
    if (!isValidCatalogProduct(product, id)) {
      throw new Error("Invalid catalog response");
    }
    products.push(product);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      unavailable.push(id);
    } else {
      throw error;
    }
  }
}

export function refreshCartCatalog(store: CartStore): Promise<boolean> {
  const pending = requests.get(store);
  if (pending) return pending;
  const ids = store.getState().lines.map((line) => line.productId);
  if (ids.length === 0) {
    if (store.getState().catalogStatus === "idle") {
      store.getState().reconcileProducts([], []);
    }
    return Promise.resolve(true);
  }
  store.getState().beginCatalogRefresh();
  const request = (async () => {
    try {
      const products: CatalogProduct[] = [];
      const unavailable: string[] = [];

      if (ids.length >= BULK_REFRESH_THRESHOLD) {
        const { data, meta } = await apiClientWithMeta<
          CatalogProduct[],
          { pagination?: { hasNext?: boolean; totalPages?: number } }
        >(`${API_CONFIG.ENDPOINTS.PRODUCTS}?limit=100`, {
          credentials: "omit",
          skipAuthRefresh: true,
        });
        if (!Array.isArray(data)) {
          throw new Error("Invalid catalog response");
        }
        const byId = new Map<string, CatalogProduct>();
        for (const item of data) {
          if (isValidCatalogProduct(item)) {
            byId.set(item.id, item);
          }
        }
        const hasMorePages =
          meta?.pagination?.hasNext ??
          (typeof meta?.pagination?.totalPages === "number"
            ? meta.pagination.totalPages > 1
            : false);
        const missingIds: string[] = [];
        for (const id of ids) {
          const found = byId.get(id);
          if (found) products.push(found);
          else if (hasMorePages) missingIds.push(id);
          else unavailable.push(id);
        }
        if (missingIds.length > 0) {
          await Promise.all(
            missingIds.map((id) =>
              fetchSingleProduct(id, products, unavailable),
            ),
          );
        }
      } else {
        await Promise.all(
          ids.map((id) => fetchSingleProduct(id, products, unavailable)),
        );
      }

      store.getState().reconcileProducts(products, unavailable);
      return true;
    } catch {
      store.getState().failCatalogRefresh();
      return false;
    }
  })();
  requests.set(store, request);
  void request.finally(() => requests.delete(store));
  return request;
}
