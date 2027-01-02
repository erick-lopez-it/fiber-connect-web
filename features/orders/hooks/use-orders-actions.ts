"use client";

import { useCallback, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import { useToast } from "@/shared/ui/toast-provider";
import { apiClient } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type {
  OrderStatus,
  ProductOrder,
  ServiceOrder,
  ServiceOrderStatus,
  UnifiedOrder,
} from "../orders.types";
import type { useUnifiedOrders } from "./use-unified-orders";

export type BulkConfirmAction = "paid" | "complete" | null;

type UnifiedOrdersApi = ReturnType<typeof useUnifiedOrders>;

const pendingCancellationReasons = new Map<string, string>();

export function setPendingCancellationReason(
  orderId: string,
  reason?: string,
): void {
  const clean = reason?.trim();
  if (clean) {
    pendingCancellationReasons.set(orderId, clean);
  } else {
    pendingCancellationReasons.delete(orderId);
  }
}

function consumePendingCancellationReason(orderId: string): string | undefined {
  const reason = pendingCancellationReasons.get(orderId);
  pendingCancellationReasons.delete(orderId);
  return reason;
}

export function useOrdersActions(
  ordersApi: UnifiedOrdersApi,
  selectedOrdersList: UnifiedOrder[],
  clearSelection: () => void,
) {
  const { notifications, showError, showSuccess, removeNotification } =
    useToast();
  const [selectedOrder, setSelectedOrder] = useState<ProductOrder | null>(null);
  const [selectedServiceOrder, setSelectedServiceOrder] =
    useState<ServiceOrder | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showServiceDetailModal, setShowServiceDetailModal] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [cancelConfirmOrder, setCancelConfirmOrder] =
    useState<UnifiedOrder | null>(null);
  const [bulkConfirmAction, setBulkConfirmAction] =
    useState<BulkConfirmAction>(null);

  const handleViewDetails = useCallback(
    async (order: UnifiedOrder) => {
      try {
        if (order.type === "PRODUCT" && order.originalOrder) {
          setSelectedOrder(
            await apiClient<ProductOrder>(
              `${API_CONFIG.ENDPOINTS.ORDERS}/${order.id}`,
            ),
          );
          setShowDetailModal(true);
        } else if (order.type === "SERVICE" && order.originalServiceOrder) {
          setSelectedServiceOrder(
            await apiClient<ServiceOrder>(
              `${API_CONFIG.ENDPOINTS.ORDERS}/${order.id}`,
            ),
          );
          setShowServiceDetailModal(true);
        }
      } catch (err) {
        showError("Error", getErrorMessage(err, "Error al cargar detalles"));
      }
    },
    [showError],
  );

  const executeStatusChange = useCallback(
    async (
      order: UnifiedOrder,
      newStatus: string,
      cancellationReason?: string,
    ) => {
      try {
        const queuedReason = consumePendingCancellationReason(order.id);
        const trimmedReason = (cancellationReason ?? queuedReason)?.trim();

        if (newStatus === "CANCELLED" && trimmedReason) {
          await apiClient(`${API_CONFIG.ENDPOINTS.ORDERS}/${order.id}`, {
            method: "PATCH",
            body: {
              status: "CANCELLED",
              cancellationReason: trimmedReason,
            },
          });
          if (order.type === "PRODUCT") {
            await ordersApi.refetchProductOrders();
          } else {
            await ordersApi.refetchServiceOrders();
          }
        } else if (order.type === "PRODUCT") {
          await ordersApi.updateProductOrderStatus(
            order.id,
            newStatus as OrderStatus,
          );
          await ordersApi.refetchProductOrders();
        } else {
          await ordersApi.updateServiceOrderStatus(
            order.id,
            newStatus as ServiceOrderStatus,
          );
          await ordersApi.refetchServiceOrders();
        }
        showSuccess("Éxito", "Estado actualizado correctamente");
      } catch (err) {
        showError("Error", getErrorMessage(err, "Error al actualizar estado"));
      }
    },
    [ordersApi, showSuccess, showError],
  );

  const handleStatusChange = useCallback(
    (order: UnifiedOrder, newStatus: string) => {
      if (newStatus === "CANCELLED") setCancelConfirmOrder(order);
      else void executeStatusChange(order, newStatus);
    },
    [executeStatusChange],
  );

  const handlePaymentToggle = useCallback(
    async (order: UnifiedOrder, isPaid: boolean) => {
      try {
        if (order.type === "PRODUCT") {
          await ordersApi.updateProductPaymentStatus(order.id, isPaid);
          await ordersApi.refetchProductOrders();
        } else {
          await ordersApi.updateServicePaymentStatus(order.id, isPaid);
          await ordersApi.refetchServiceOrders();
        }
        showSuccess("Éxito", "Estado de pago actualizado");
      } catch (err) {
        showError("Error", getErrorMessage(err, "Error al actualizar pago"));
      }
    },
    [ordersApi, showSuccess, showError],
  );

  const handleWhatsappSent = useCallback(
    async (orderId: string) => {
      try {
        await ordersApi.markWhatsappSent(orderId);
        await ordersApi.refetchProductOrders();
        showSuccess("Éxito", "WhatsApp marcado como enviado");
      } catch (err) {
        showError("Error", getErrorMessage(err, "Error al marcar WhatsApp"));
      }
    },
    [ordersApi, showSuccess, showError],
  );

  const runBulk = useCallback(
    async (mode: "paid" | "complete") => {
      const ids = selectedOrdersList
        .filter((o) => (mode === "paid" ? !o.isPaid : o.status !== "COMPLETED"))
        .map((o) => o.id);
      if (ids.length === 0) return;
      setBulkBusy(true);
      try {
        if (mode === "paid") await ordersApi.bulkUpdateProductPaid(ids, true);
        else await ordersApi.bulkUpdateProductStatus(ids, "COMPLETED");
        await ordersApi.refetchServiceOrders();
        clearSelection();
        showSuccess(
          mode === "paid" ? "Pagos actualizados" : "Órdenes completadas",
          mode === "paid"
            ? `${ids.length} órdenes marcadas como pagadas.`
            : `${ids.length} órdenes actualizadas.`,
        );
      } catch (err) {
        showError(
          "Error",
          getErrorMessage(err, "No se pudo completar el lote"),
        );
      } finally {
        setBulkBusy(false);
      }
    },
    [selectedOrdersList, ordersApi, clearSelection, showSuccess, showError],
  );

  return {
    notifications,
    removeNotification,
    selectedOrder,
    selectedServiceOrder,
    showDetailModal,
    showServiceDetailModal,
    closeProductModal: () => {
      setShowDetailModal(false);
      setSelectedOrder(null);
    },
    closeServiceModal: () => {
      setShowServiceDetailModal(false);
      setSelectedServiceOrder(null);
    },
    bulkBusy,
    cancelConfirmOrder,
    setCancelConfirmOrder,
    bulkConfirmAction,
    setBulkConfirmAction,
    handleViewDetails,
    executeStatusChange,
    handleStatusChange,
    handlePaymentToggle,
    handleWhatsappSent,
    handleBulkMarkPaid: () => runBulk("paid"),
    handleBulkComplete: () => runBulk("complete"),
  };
}
