"use client";

import { useId, useState } from "react";
import { FiAlertTriangle, FiCheck, FiDollarSign, FiX } from "react-icons/fi";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import ModalDialog from "@/shared/ui/modal-dialog";
import type { ExportFormat } from "@/shared/utils/server-export";
import { setPendingCancellationReason } from "../hooks/use-orders-actions";
import type { BulkConfirmAction } from "../hooks/use-orders-manager";
import type { ProductOrder, ServiceOrder, UnifiedOrder } from "../orders.types";
import { productOrderToUnified, serviceOrderToUnified } from "../orders.utils";
import ProductOrderDetailModal from "./product-order-detail-modal";
import ServiceOrderDetailModal from "./service-order-detail-modal";

interface OrdersBulkAndModalsProps {
  selectedOrder: ProductOrder | null;
  selectedServiceOrder: ServiceOrder | null;
  showDetailModal: boolean;
  showServiceDetailModal: boolean;
  onCloseProductModal: () => void;
  onCloseServiceModal: () => void;
  onStatusChange: (order: UnifiedOrder, status: string) => void;
  onPaymentToggle: (order: UnifiedOrder, isPaid: boolean) => void;
  selectedCount: number;
  selectedOrdersList: UnifiedOrder[];
  bulkBusy: boolean;
  onClearSelection: () => void;
  onExportSelected: (
    source: UnifiedOrder[],
    filename: string,
    format?: ExportFormat,
  ) => void;
  cancelConfirmOrder: UnifiedOrder | null;
  onCloseCancelConfirm: () => void;
  onConfirmCancel: (order: UnifiedOrder, cancellationReason?: string) => void;
  bulkConfirmAction: BulkConfirmAction;
  onRequestBulkAction: (action: BulkConfirmAction) => void;
  onConfirmBulkPaid: () => void;
  onConfirmBulkComplete: () => void;
}

export default function OrdersBulkAndModals({
  selectedOrder,
  selectedServiceOrder,
  showDetailModal,
  showServiceDetailModal,
  onCloseProductModal,
  onCloseServiceModal,
  onStatusChange,
  onPaymentToggle,
  selectedCount,
  selectedOrdersList,
  bulkBusy,
  onClearSelection,
  onExportSelected,
  cancelConfirmOrder,
  onCloseCancelConfirm,
  onConfirmCancel,
  bulkConfirmAction,
  onRequestBulkAction,
  onConfirmBulkPaid,
  onConfirmBulkComplete,
}: OrdersBulkAndModalsProps) {
  const cancelTitleId = useId();
  const cancelDescId = useId();
  const cancelReasonId = useId();
  const [cancelDraft, setCancelDraft] = useState<{
    orderId: string;
    reason: string;
  }>({ orderId: "", reason: "" });

  const cancelReason =
    cancelConfirmOrder && cancelDraft.orderId === cancelConfirmOrder.id
      ? cancelDraft.reason
      : "";

  const handleDismissCancel = () => {
    if (cancelConfirmOrder) {
      setPendingCancellationReason(cancelConfirmOrder.id, undefined);
    }
    setCancelDraft({ orderId: "", reason: "" });
    onCloseCancelConfirm();
  };

  return (
    <>
      {showDetailModal && selectedOrder && (
        <ProductOrderDetailModal
          order={selectedOrder}
          onClose={onCloseProductModal}
          onStatusChange={(_orderId, status) =>
            onStatusChange(productOrderToUnified(selectedOrder), status)
          }
          onPaymentToggle={(_orderId, isPaid) =>
            onPaymentToggle(productOrderToUnified(selectedOrder), isPaid)
          }
        />
      )}

      {showServiceDetailModal && selectedServiceOrder && (
        <ServiceOrderDetailModal
          order={selectedServiceOrder}
          onClose={onCloseServiceModal}
          onStatusChange={(_orderId, status) =>
            onStatusChange(serviceOrderToUnified(selectedServiceOrder), status)
          }
          onPaymentToggle={(_orderId, isPaid) =>
            onPaymentToggle(serviceOrderToUnified(selectedServiceOrder), isPaid)
          }
        />
      )}

      {selectedCount > 0 && (
        <section className="fc-bulk-bar" aria-label="Acciones masivas">
          <span className="t-pill bg-(--t-primary) text-(--t-on-primary)">
            {selectedCount}{" "}
            {selectedCount === 1 ? "seleccionada" : "seleccionadas"}
          </span>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => onRequestBulkAction("paid")}
            className="t-btn-sm disabled:opacity-50"
          >
            <FiDollarSign className="size-3.5" />
            Marcar pagadas
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => onRequestBulkAction("complete")}
            className="t-btn-sm disabled:opacity-50"
          >
            <FiCheck className="size-3.5" />
            Completar
          </button>
          <ExportActionMenu
            size="sm"
            label="Exportar"
            disabled={bulkBusy}
            onExportXlsx={() =>
              onExportSelected(
                selectedOrdersList,
                "ordenes-seleccionadas",
                "xlsx",
              )
            }
            onExportCsv={() =>
              onExportSelected(
                selectedOrdersList,
                "ordenes-seleccionadas",
                "csv",
              )
            }
          />
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Limpiar selección"
            className="rounded-lg flex items-center justify-center size-7 text-(--t-side-dim) hover:text-(--t-side-text)"
          >
            <FiX className="size-4" />
          </button>
        </section>
      )}

      <ModalDialog
        isOpen={Boolean(cancelConfirmOrder)}
        onClose={handleDismissCancel}
        ariaLabelledBy={cancelTitleId}
        ariaDescribedBy={cancelDescId}
        className="w-full max-w-md"
      >
        <div className="t-card rounded-[22px] shadow-xl w-full p-5 sm:p-6 border border-(--t-line)">
          <div className="flex items-start gap-3">
            <span className="t-disc text-(--t-bad) bg-(--t-bad-soft)!">
              <FiAlertTriangle className="size-4" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <h3
                id={cancelTitleId}
                className="text-[16px] sm:text-[18px] font-semibold text-(--t-text) pr-2"
              >
                Cancelar orden
              </h3>
              <p
                id={cancelDescId}
                className="mt-1 text-[13px] text-(--t-muted)"
              >
                {cancelConfirmOrder
                  ? `¿Estás seguro de que querés cancelar la orden #${cancelConfirmOrder.orderNumber}?`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDismissCancel}
              className="shrink-0 t-ibtn size-8!"
              aria-label="Cerrar diálogo de cancelación"
            >
              <FiX className="size-4" />
            </button>
          </div>

          <div className="mt-4 space-y-1.5">
            <label htmlFor={cancelReasonId} className="t-field-label">
              <span>Motivo de cancelación</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <textarea
              id={cancelReasonId}
              rows={3}
              maxLength={500}
              value={cancelReason}
              onChange={(e) => {
                if (!cancelConfirmOrder) return;
                setCancelDraft({
                  orderId: cancelConfirmOrder.id,
                  reason: e.target.value,
                });
              }}
              className="t-textarea w-full resize-none text-xs sm:text-sm"
            />
          </div>

          <div className="t-modal-footer">
            <button
              type="button"
              // biome-ignore lint/a11y/noAutofocus: Safe action receives initial focus inside destructive confirmation dialog
              autoFocus
              className="t-btn"
              onClick={handleDismissCancel}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="t-btn-danger"
              onClick={() => {
                const target = cancelConfirmOrder;
                const trimmedReason = cancelReason.trim() || undefined;
                setCancelDraft({ orderId: "", reason: "" });
                onCloseCancelConfirm();
                if (target) {
                  setPendingCancellationReason(target.id, trimmedReason);
                  onConfirmCancel(target, trimmedReason);
                }
              }}
            >
              Cancelar orden
            </button>
          </div>
        </div>
      </ModalDialog>

      <ConfirmModal
        isOpen={Boolean(bulkConfirmAction)}
        onClose={() => onRequestBulkAction(null)}
        onConfirm={() => {
          const action = bulkConfirmAction;
          onRequestBulkAction(null);
          if (action === "paid") onConfirmBulkPaid();
          else if (action === "complete") onConfirmBulkComplete();
        }}
        title={
          bulkConfirmAction === "paid"
            ? "Marcar órdenes como pagadas"
            : "Completar órdenes seleccionadas"
        }
        message={
          bulkConfirmAction === "paid"
            ? `¿Querés marcar como pagadas las órdenes seleccionadas (${selectedCount})?`
            : `¿Querés marcar como completadas las órdenes seleccionadas (${selectedCount})?`
        }
        confirmText="Confirmar"
        type="warning"
        isLoading={bulkBusy}
      />
    </>
  );
}
