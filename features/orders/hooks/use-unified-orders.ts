"use client";

import { useCallback, useMemo } from "react";
import type { UnifiedOrder } from "../orders.types";
import { productOrderToUnified, serviceOrderToUnified } from "../orders.utils";
import { useProductOrders } from "./use-product-orders";
import { useServiceOrders } from "./use-service-orders";

export function useUnifiedOrders(options?: { autoFetch?: boolean }) {
  const autoFetch = options?.autoFetch ?? true;

  const {
    orders: productOrders,
    loading: productOrdersLoading,
    error: productOrdersError,
    refetch: refetchProductOrders,
    createOrder: createProductOrder,
    updateStatus: updateProductOrderStatus,
    updatePaymentStatus: updateProductPaymentStatus,
    bulkUpdateStatus: bulkUpdateProductStatus,
    bulkUpdatePaid: bulkUpdateProductPaid,
    markWhatsappSent,
  } = useProductOrders({ autoFetch });

  const {
    orders: serviceOrders,
    loading: serviceOrdersLoading,
    error: serviceOrdersError,
    refetch: refetchServiceOrders,
    updateStatus: updateServiceOrderStatus,
    updatePaymentStatus: updateServicePaymentStatus,
    bulkUpdateStatus: bulkUpdateServiceStatus,
    bulkUpdatePaid: bulkUpdateServicePaid,
  } = useServiceOrders({ autoFetch });

  const unifiedOrders = useMemo<UnifiedOrder[]>(() => {
    const products = (productOrders ?? []).map(productOrderToUnified);
    const services = (serviceOrders ?? []).map(serviceOrderToUnified);
    return [...products, ...services].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [productOrders, serviceOrders]);

  const refetch = useCallback(async () => {
    await Promise.all([refetchProductOrders(), refetchServiceOrders()]);
  }, [refetchProductOrders, refetchServiceOrders]);

  const loading = autoFetch
    ? productOrdersLoading || serviceOrdersLoading
    : false;
  const error = autoFetch
    ? (productOrdersError ?? serviceOrdersError ?? null)
    : null;

  return {
    unifiedOrders,
    productOrders,
    serviceOrders,
    loading,
    productOrdersLoading,
    serviceOrdersLoading,
    error,
    productOrdersError,
    serviceOrdersError,
    refetch,
    refetchProductOrders,
    refetchServiceOrders,
    createProductOrder,
    updateProductOrderStatus,
    updateProductPaymentStatus,
    bulkUpdateProductStatus,
    bulkUpdateProductPaid,
    markWhatsappSent,
    updateServiceOrderStatus,
    updateServicePaymentStatus,
    bulkUpdateServiceStatus,
    bulkUpdateServicePaid,
  };
}
