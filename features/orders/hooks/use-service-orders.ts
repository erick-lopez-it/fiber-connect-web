"use client";

import { useSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { useResource } from "@/shared/hooks/use-resource";
import { apiClient, apiPatch } from "@/shared/utils/api-client";
import type { ServiceOrder, ServiceOrderStatus } from "../orders.types";

function transformServiceOrders(data: unknown): ServiceOrder[] {
  return (
    (data as { items?: ServiceOrder[]; serviceRequests?: ServiceOrder[] })
      ?.items ||
    (data as { serviceRequests?: ServiceOrder[] })?.serviceRequests ||
    (Array.isArray(data) ? (data as ServiceOrder[]) : [])
  );
}

export const useServiceOrders = (options?: { autoFetch?: boolean }) => {
  const session = useSession();
  const {
    data: orders,
    loading,
    error,
    refetch,
    updateOptimistically,
  } = useResource<ServiceOrder>({
    endpoint: API_CONFIG.ENDPOINTS.ORDERS,
    fetchQuery: "type=SERVICE&limit=100",
    autoFetch: options?.autoFetch ?? true,
    defaultFetchError: "Error al cargar órdenes de servicio",
    transformResponse: transformServiceOrders,
    onCreateStrategy: "refetch",
    requiresAuth: true,
    session,
  });

  const updateStatus = async (id: string, status: ServiceOrderStatus) => {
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

  const bulkUpdateStatus = async (
    ids: string[],
    status: ServiceOrderStatus,
  ) => {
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

  return {
    orders,
    loading,
    error,
    refetch,
    updateStatus,
    updatePaymentStatus,
    bulkUpdateStatus,
    bulkUpdatePaid,
  };
};
