"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  ProductOrder,
  ServiceOrder,
} from "@/features/orders/orders.types";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { fetchAllPaginated } from "@/shared/utils/paginated-fetch";
import {
  aggregateCustomersFromOrders,
  type CustomerSummary,
} from "../customers.utils";

export interface BackendCustomerDto {
  id: string;
  name: string;
  phone: string;
  normalizedPhone?: string;
  email: string | null;
  address: string | null;
  notes?: string | null;
  customFields?: Record<string, unknown> | null;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

export interface CustomerMutationInput {
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  customFields?: Record<string, unknown> | null;
}

function normalizePhoneMatchKey(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  let clean = digits;
  if (clean.startsWith("549") && clean.length >= 12) {
    clean = clean.slice(3);
  } else if (clean.startsWith("54") && clean.length >= 11) {
    clean = clean.slice(2);
  }
  if (clean.startsWith("0") && clean.length > 9) {
    clean = clean.slice(1);
  }
  return clean.slice(-10);
}

export function useCustomers(
  productOrders: ProductOrder[] = [],
  serviceOrders: ServiceOrder[] = [],
  options?: { autoFetch?: boolean },
) {
  const session = useOptionalSession();
  const [remoteCustomers, setRemoteCustomers] = useState<
    BackendCustomerDto[] | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const autoFetch = options?.autoFetch ?? true;
  const isLiveSession = Boolean(session?.isAuthenticated);

  const fetchCustomers = useCallback(async () => {
    if (!isLiveSession) return;
    setLoading(true);
    setError(null);
    try {
      const items = await fetchAllPaginated<BackendCustomerDto>(
        API_CONFIG.ENDPOINTS.CUSTOMERS,
      );
      setRemoteCustomers(items);
    } catch (err) {
      setError(getErrorMessage(err, "Error al cargar clientes"));
    } finally {
      setLoading(false);
    }
  }, [isLiveSession]);

  useEffect(() => {
    if (!autoFetch) return;
    void fetchCustomers();
  }, [autoFetch, fetchCustomers]);

  const getCustomerById = useCallback(async (id: string) => {
    return apiGet<BackendCustomerDto>(
      `${API_CONFIG.ENDPOINTS.CUSTOMERS}/${id}`,
    );
  }, []);

  const getCustomerByPhone = useCallback(async (phone: string) => {
    try {
      return await apiGet<BackendCustomerDto>(
        API_CONFIG.ENDPOINTS.CUSTOMERS_BY_PHONE(phone),
      );
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 404) {
        return null;
      }
      throw err;
    }
  }, []);

  const createCustomer = useCallback(
    async (input: CustomerMutationInput) => {
      const created = await apiPost<BackendCustomerDto>(
        API_CONFIG.ENDPOINTS.CUSTOMERS,
        input,
      );
      await fetchCustomers();
      return created;
    },
    [fetchCustomers],
  );

  const updateCustomer = useCallback(
    async (id: string, input: Partial<CustomerMutationInput>) => {
      const updated = await apiPatch<BackendCustomerDto>(
        `${API_CONFIG.ENDPOINTS.CUSTOMERS}/${id}`,
        input,
      );
      await fetchCustomers();
      return updated;
    },
    [fetchCustomers],
  );

  const deleteCustomer = useCallback(
    async (id: string) => {
      await apiDelete(`${API_CONFIG.ENDPOINTS.CUSTOMERS}/${id}`);
      await fetchCustomers();
    },
    [fetchCustomers],
  );

  const aggregated = aggregateCustomersFromOrders(productOrders, serviceOrders);

  if (!remoteCustomers || remoteCustomers.length === 0) {
    return {
      customers: aggregated,
      loading,
      error,
      refetch: fetchCustomers,
      getCustomerById,
      getCustomerByPhone,
      createCustomer,
      updateCustomer,
      deleteCustomer,
    };
  }

  const byPhone = new Map<string, CustomerSummary>();
  for (const c of aggregated) {
    const key = normalizePhoneMatchKey(c.phone);
    if (key) byPhone.set(key, c);
  }

  const merged: CustomerSummary[] = remoteCustomers.map((rc) => {
    const key = normalizePhoneMatchKey(rc.normalizedPhone || rc.phone);
    const matched = key ? byPhone.get(key) : undefined;
    const totalSpent = rc.totalSpent ?? matched?.totalSpent ?? 0;
    const paidAmount = matched?.paidAmount ?? 0;
    const pendingAmount = matched ? Math.max(0, matched.pendingAmount) : 0;
    return {
      id: rc.id,
      key: rc.id,
      name: rc.name,
      phone: rc.phone,
      email: rc.email ?? matched?.email ?? null,
      address: rc.address ?? matched?.address ?? null,
      notes: rc.notes ?? null,
      customFields: rc.customFields ?? null,
      ordersCount: rc.ordersCount ?? matched?.ordersCount ?? 0,
      productOrdersCount: matched?.productOrdersCount ?? 0,
      serviceOrdersCount: matched?.serviceOrdersCount ?? 0,
      totalSpent,
      paidAmount,
      pendingAmount,
      lastOrderAt: rc.lastOrderAt ?? matched?.lastOrderAt ?? "",
      orders: matched?.orders ?? [],
    };
  });

  return {
    customers: merged,
    loading,
    error,
    refetch: fetchCustomers,
    getCustomerById,
    getCustomerByPhone,
    createCustomer,
    updateCustomer,
    deleteCustomer,
  };
}
