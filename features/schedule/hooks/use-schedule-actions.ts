"use client";

import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useState,
} from "react";
import type {
  ServiceOrder,
  ServiceOrderStatus,
} from "@/features/orders/orders.types";
import { getServiceOrderStatusLabel } from "@/features/orders/orders.utils";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  buildWhatsAppUrl,
  renderWhatsAppTemplate,
} from "@/shared/utils/whatsapp-templates";
import type { RescheduleFormInput } from "../schedule.types";
import type { ReschedulePayload } from "./use-schedule";

interface UseScheduleActionsParams {
  updateStatus: (id: string, status: ServiceOrderStatus) => Promise<unknown>;
  updatePaymentStatus: (id: string, isPaid: boolean) => Promise<unknown>;
  reschedule: (orderId: string, payload: ReschedulePayload) => Promise<unknown>;
  refetch: () => Promise<void>;
  refetchServiceOrders: () => Promise<void>;
  setSelectedOrder: Dispatch<SetStateAction<ServiceOrder | null>>;
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
}

export function useScheduleActions({
  updateStatus,
  updatePaymentStatus,
  reschedule,
  refetch,
  refetchServiceOrders,
  setSelectedOrder,
  showSuccess,
  showError,
}: UseScheduleActionsParams) {
  const { company, templates } = useCompanySettings();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [cancelVisitOrder, setCancelVisitOrder] = useState<ServiceOrder | null>(
    null,
  );

  const executeStatusChange = useCallback(
    async (order: ServiceOrder, nextStatus: ServiceOrderStatus) => {
      setUpdatingId(order.id);
      try {
        await updateStatus(order.id, nextStatus);
        await refetch();
        setSelectedOrder((prev) =>
          prev && prev.id === order.id ? { ...prev, status: nextStatus } : prev,
        );
        showSuccess(
          "Estado actualizado",
          `#${order.orderNumber} → ${getServiceOrderStatusLabel(nextStatus)}`,
        );
      } catch (err) {
        showError(
          "Error",
          getErrorMessage(err, "No se pudo actualizar estado"),
        );
      } finally {
        setUpdatingId(null);
      }
    },
    [updateStatus, refetch, setSelectedOrder, showSuccess, showError],
  );

  const handleStatusChange = useCallback(
    (order: ServiceOrder, nextStatus: ServiceOrderStatus) => {
      if (nextStatus === "CANCELLED") {
        setCancelVisitOrder(order);
        return;
      }
      void executeStatusChange(order, nextStatus);
    },
    [executeStatusChange],
  );

  const handlePaymentToggle = useCallback(
    async (order: ServiceOrder) => {
      setUpdatingId(order.id);
      const nextPaid = !order.isPaid;
      try {
        await updatePaymentStatus(order.id, nextPaid);
        await refetch();
        setSelectedOrder((prev) =>
          prev && prev.id === order.id ? { ...prev, isPaid: nextPaid } : prev,
        );
        showSuccess(
          "Pago actualizado",
          nextPaid ? "Marcado como pagado" : "Marcado como pendiente",
        );
      } catch (err) {
        showError("Error", getErrorMessage(err, "No se pudo actualizar pago"));
      } finally {
        setUpdatingId(null);
      }
    },
    [updatePaymentStatus, refetch, setSelectedOrder, showSuccess, showError],
  );

  const handleReschedule = useCallback(
    async (order: ServiceOrder, input: RescheduleFormInput) => {
      if (!input.date) return;
      setIsRescheduling(true);
      try {
        const isoDate = new Date(`${input.date}T12:00:00`).toISOString();
        await reschedule(order.id, {
          preferredDate: isoDate,
          preferredTime: input.time.trim() || null,
          technicianName: input.tech.trim() || null,
        });
        await refetchServiceOrders();
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                preferredDate: isoDate,
                preferredTime: input.time.trim() || null,
                technicianName: input.tech.trim() || null,
              }
            : null,
        );
        showSuccess("Visita reprogramada", `#${order.orderNumber}`);
      } catch (err) {
        showError(
          "Error",
          getErrorMessage(err, "No se pudo reprogramar la visita"),
        );
      } finally {
        setIsRescheduling(false);
      }
    },
    [
      reschedule,
      refetchServiceOrders,
      setSelectedOrder,
      showSuccess,
      showError,
    ],
  );

  const confirmCancelVisit = useCallback(() => {
    const target = cancelVisitOrder;
    setCancelVisitOrder(null);
    if (target) void executeStatusChange(target, "CANCELLED");
  }, [cancelVisitOrder, executeStatusChange]);

  const getOrderWhatsAppUrl = useCallback(
    (order: ServiceOrder): string => {
      const msg = renderWhatsAppTemplate(templates.techOnWay, {
        cliente: order.customerName,
        empresa: company.brandName,
        servicio: order.serviceName,
        fecha: order.preferredDate ?? "fecha a confirmar",
        hora: order.preferredTime ?? "horario a confirmar",
        orden: `#${order.orderNumber}`,
      });
      return buildWhatsAppUrl(order.customerPhone, msg);
    },
    [templates.techOnWay, company.brandName],
  );

  return {
    updatingId,
    isRescheduling,
    cancelVisitOrder,
    setCancelVisitOrder,
    getOrderWhatsAppUrl,
    handleStatusChange,
    handlePaymentToggle,
    handleReschedule,
    confirmCancelVisit,
  };
}
