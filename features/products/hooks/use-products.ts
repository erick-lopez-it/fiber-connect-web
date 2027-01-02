"use client";

import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { useResource } from "@/shared/hooks/use-resource";
import { productResponseSchema } from "../products.schemas";
import type { Product } from "../products.types";

export interface UseProductsOptions {
  initialData?: Product[];
  autoFetch?: boolean;
}

export const useProducts = (options?: UseProductsOptions) => {
  const session = useOptionalSession();
  const {
    data: products,
    loading,
    error,
    refetch,
    create,
    update,
    delete: deleteResource,
  } = useResource<Product>({
    endpoint: API_CONFIG.ENDPOINTS.PRODUCTS,
    fetchQuery: "limit=100",
    schema: productResponseSchema,
    initialData: options?.initialData,
    autoFetch: options?.autoFetch ?? true,
    defaultFetchError: "Error al cargar productos",
    defaultCreateError: "Error al crear producto",
    defaultUpdateError: "Error al actualizar producto",
    defaultDeleteError: "Error al eliminar producto",
    onCreateStrategy: "optimistic",
    onDeleteStrategy: "remove",
    requiresAuth: session !== undefined,
    session,
  });

  return {
    products,
    loading,
    error,
    refetch,
    createProduct: create,
    updateProduct: update,
    deleteProduct: deleteResource,
  };
};
