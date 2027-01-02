import { API_CONFIG } from "@/shared/config/api.config";
import { apiClient, apiGet, apiPatch } from "@/shared/utils/api-client";
import { productResponseSchema } from "../products.schemas";
import type { Product } from "../products.types";

export const productsApi = {
  getAll: () =>
    apiClient<Product[]>(`${API_CONFIG.ENDPOINTS.PRODUCTS}?limit=100`, {
      schema: productResponseSchema.array(),
    }),

  getCategories: () =>
    apiGet<string[]>(API_CONFIG.ENDPOINTS.PRODUCTS_CATEGORIES),

  getById: (id: string) =>
    apiClient<Product>(`${API_CONFIG.ENDPOINTS.PRODUCTS}/${id}`, {
      schema: productResponseSchema,
    }),

  create: (data: Partial<Product>) =>
    apiClient<Product>(API_CONFIG.ENDPOINTS.PRODUCTS, {
      method: "POST",
      body: data,
      schema: productResponseSchema,
    }),

  update: (id: string, data: Partial<Product>) =>
    apiClient<Product>(`${API_CONFIG.ENDPOINTS.PRODUCTS}/${id}`, {
      method: "PATCH",
      body: data,
      schema: productResponseSchema,
    }),

  uploadImage: (id: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient<Product>(API_CONFIG.ENDPOINTS.PRODUCTS_IMAGE(id), {
      method: "POST",
      body: formData,
      schema: productResponseSchema,
    });
  },

  bulkStatus: async (ids: string[], isActive: boolean) => {
    for (let i = 0; i < ids.length; i += 200) {
      await apiPatch<{ updatedCount: number }>(
        API_CONFIG.ENDPOINTS.PRODUCTS_BULK_STATUS,
        {
          ids: ids.slice(i, i + 200),
          isActive,
        },
      );
    }
  },

  bulkPrice: async (
    ids: string[],
    mode: "percent" | "fixed",
    value: number,
  ) => {
    for (let i = 0; i < ids.length; i += 200) {
      await apiPatch<{ updatedCount: number }>(
        API_CONFIG.ENDPOINTS.PRODUCTS_BULK_PRICE,
        {
          ids: ids.slice(i, i + 200),
          mode,
          value,
        },
      );
    }
  },

  delete: (id: string) =>
    apiClient(`${API_CONFIG.ENDPOINTS.PRODUCTS}/${id}`, {
      method: "DELETE",
    }),
};
