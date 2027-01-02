"use client";

import { useSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { useResource } from "@/shared/hooks/use-resource";
import { apiClient, apiPatch } from "@/shared/utils/api-client";
import type { OrderStatus, ProductOrder } from "../orders.types";

function transformProductOrders(data: unknown): ProductOrder[] {
  return (
    (data as { orders?: ProductOrder[]; items?: ProductOrder[] })?.orders ||
    (data as { items?: ProductOrder[] })?.items ||
    (Array.isArray(data) ? (data as ProductOrder[]) : [])
  );
}

export const useProductOrders = (options?: { autoFetch?: boolean }) => {
  const session = useSession();
  const {
    data: orders,
    loading,
    error,
    refetch,
    create,
    updateOptimistically,
  } = useResource<ProductOrder>({
    endpoint: API_CONFIG.ENDPOINTS.ORDERS,
    fetchQuery: "type=PRODUCT&limit=100",
    autoFetch: options?.autoFetch ?? true,
    defaultFetchError: "Error al cargar órdenes",
    defaultCreateError: "Error al crear orden",
    transformResponse: transformProductOrders,
    onCreateStrategy: "refetch",
    requiresAuth: true,
    session,
  });

  const updateStatus = async (id: string, status: OrderStatus) => {
    try {
      updateOptimistically((prev) =>
        prev.map((order) => (order.id === id ? { ...order, status } : order)),
      );
      return await apiClient(`${API_CONFIG.ENDPOINTS.ORDERS}/${id}`, {
        method: "PATCH",
        body: { status },
      });
    } catch (err) {
      await refetch();
      throw err;
    }
  };

  const updatePaymentStatus = async (id: string, isPaid: boolean) => {
    try {
      updateOptimistically((prev) =>
        prev.map((order) => (order.id === id ? { ...order, isPaid } : order)),
      );
      return await apiClient(`${API_CONFIG.ENDPOINTS.ORDERS}/${id}`, {
        method: "PATCH",
        body: { isPaid },
      });
    } catch (err) {
      await refetch();
      throw err;
    }
  };

  const bulkUpdateStatus = async (ids: string[], status: OrderStatus) => {
    if (ids.length === 0) return;
    for (let i = 0; i < ids.length; i += 100) {
      await apiPatch(API_CONFIG.ENDPOINTS.ORDERS_BULK_STATUS, {
        ids: ids.slice(i, i + 100),
        status,
      });
    }
    await refetch();
  };

  const bulkUpdatePaid = async (ids: string[], isPaid: boolean) => {
    if (ids.length === 0) return;
    for (let i = 0; i < ids.length; i += 100) {
      await apiPatch(API_CONFIG.ENDPOINTS.ORDERS_BULK_PAID, {
        ids: ids.slice(i, i + 100),
        isPaid,
      });
    }
    await refetch();
  };

  const markWhatsappSent = async (id: string) => {
    const result = await apiClient(`${API_CONFIG.ENDPOINTS.ORDERS}/${id}`, {
      method: "PATCH",
      body: { whatsappSent: true },
    });
    await refetch();
    return result;
  };

  return {
    orders,
    loading,
    error,
    refetch,
    createOrder: create,
    updateStatus,
    updatePaymentStatus,
    bulkUpdateStatus,
    bulkUpdatePaid,
    markWhatsappSent,
  };
};
