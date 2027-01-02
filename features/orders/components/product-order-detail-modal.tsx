"use client";

import gsap from "gsap";
import Image from "next/image";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { FiCheck, FiCreditCard, FiX } from "react-icons/fi";
import type {
  OrderStatus,
  ProductOrder,
  ProductOrderCustomer,
  ProductOrderItem,
} from "@/features/orders/orders.types";
import {
  getPaymentMethodLabel,
  getProductOrderStatusLabel,
} from "@/features/orders/orders.utils";
import { API_CONFIG } from "@/shared/config/api.config";
import ModalDialog from "@/shared/ui/modal-dialog";
import { apiGet } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { moneyToNumber } from "@/shared/utils/money";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

type ProductOrderDetail = ProductOrder & {
  items?: ProductOrderItem[];
  customer?: ProductOrderCustomer | null;
  customFields?: Record<string, unknown> | null;
};

function formatCustomFieldValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry)).join(", ");
  }
  if (value && typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

interface ProductOrderDetailModalProps {
  order: ProductOrderDetail;
  onClose: () => void;
  onStatusChange: (orderId: string, status: OrderStatus) => void;
  onPaymentToggle: (orderId: string, isPaid: boolean) => void;
}

export default function ProductOrderDetailModal({
  order,
  onClose,
  onStatusChange,
  onPaymentToggle,
}: ProductOrderDetailModalProps) {
  const titleId = useId();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [detailOrder, setDetailOrder] = useState<ProductOrderDetail>(order);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    setDetailOrder(order);
    setDetailError(null);

    if (order.items?.length) {
      setLoadingDetail(false);
      return;
    }

    let active = true;
    setLoadingDetail(true);

    apiGet<ProductOrderDetail>(`${API_CONFIG.ENDPOINTS.ORDERS}/${order.id}`)
      .then((fetched) => {
        if (!active || !fetched) return;
        setDetailOrder({ ...order, ...fetched });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDetailError(
          getErrorMessage(err, "No se pudo cargar el detalle de la orden"),
        );
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [order]);

  const activeOrder = detailOrder;
  const items = Array.isArray(activeOrder.items) ? activeOrder.items : [];
  const customFieldEntries =
    activeOrder.customFields && typeof activeOrder.customFields === "object"
      ? Object.entries(activeOrder.customFields).filter(
          ([, value]) => value !== null && value !== undefined && value !== "",
        )
      : [];
  const linkedCustomer = activeOrder.customer ?? null;

  useLayoutEffect(() => {
    const el = drawerRef.current;
    if (!el || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el,
      { x: 40, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.34, ease: "expo.out" },
    );
    return () => {
      tween.kill();
    };
  }, []);

  return (
    <ModalDialog
      isOpen
      onClose={onClose}
      variant="drawer"
      ariaLabelledBy={titleId}
    >
      <div ref={drawerRef} className="t-drawer">
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-(--t-line)">
          <div>
            <h2
              id={titleId}
              className="text-[20px] font-semibold tracking-[-0.02em] text-(--t-text)"
            >
              Orden #{activeOrder.orderNumber}
            </h2>
            <p className="text-[12.5px] text-(--t-muted) mt-0.5">
              {activeOrder.customerName} ·{" "}
              {new Date(activeOrder.createdAt).toLocaleString("es-AR")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[10px] flex items-center justify-center text-(--t-muted) transition-colors size-8 hover:text-(--t-text) hover:bg-(--t-card-2)"
            aria-label="Cerrar detalles de la orden"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="t-paper p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/logo.svg"
                  alt="Fiber Connect"
                  width={36}
                  height={36}
                  className="size-9 object-contain shrink-0"
                />
                <div>
                  <p className="text-[14px] font-bold text-[#111111]">
                    Fiber Connect
                  </p>
                  <p className="text-[11.5px] text-[#5f5f5f]">
                    Comprobante de pedido
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#5f5f5f]">
                  ORDEN
                </p>
                <p className="text-[13.5px] font-bold text-[#111111]">
                  #{activeOrder.orderNumber}
                </p>
                {activeOrder.isPaid && (
                  <span className="t-stamp mt-1.5">PAGADO</span>
                )}
              </div>
            </div>

            <div className="border-t border-black/10 pt-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Cliente</span>
                <span className="font-semibold text-[#111111] text-right">
                  {activeOrder.customerName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Celular</span>
                <span className="font-medium text-[#111111] text-right">
                  {activeOrder.customerPhone || linkedCustomer?.phone || "-"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Email</span>
                <span className="font-medium text-[#111111] text-right break-all">
                  {activeOrder.customerEmail || linkedCustomer?.email || "-"}
                </span>
              </div>
              {(activeOrder.customerAddress || linkedCustomer?.address) && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5f5f5f]">Dirección</span>
                  <span className="font-medium text-[#111111] text-right">
                    {activeOrder.customerAddress || linkedCustomer?.address}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Estado</span>
                <span className="font-semibold text-[#111111]">
                  {getProductOrderStatusLabel(activeOrder.status)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Método de pago</span>
                <span className="font-medium text-[#111111]">
                  {getPaymentMethodLabel(activeOrder.paymentMethod)}
                </span>
              </div>
              {activeOrder.cancellationReason && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5f5f5f]">Motivo de cancelación</span>
                  <span className="font-medium text-[#991b1b] text-right">
                    {activeOrder.cancellationReason}
                  </span>
                </div>
              )}
            </div>

            {linkedCustomer && (
              <div className="border-t border-black/10 pt-4 space-y-2 text-[12.5px]">
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#5f5f5f]">
                  Cliente vinculado
                </p>
                {linkedCustomer.name && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#5f5f5f]">Nombre registrado</span>
                    <span className="font-medium text-[#111111] text-right">
                      {linkedCustomer.name}
                    </span>
                  </div>
                )}
                {linkedCustomer.notes && (
                  <div className="rounded-[10px] bg-black/4 p-2.5 text-[12px] text-[#111111]">
                    <p className="font-semibold text-[#5f5f5f] mb-0.5">
                      Notas del cliente
                    </p>
                    <p>{linkedCustomer.notes}</p>
                  </div>
                )}
              </div>
            )}

            {loadingDetail && items.length === 0 && (
              <div className="border-t border-black/10 pt-4 text-[12.5px] text-[#5f5f5f]">
                Cargando detalle de productos…
              </div>
            )}

            {detailError && items.length === 0 && (
              <div className="border-t border-black/10 pt-4 text-[12.5px] text-[#991b1b]">
                {detailError}
              </div>
            )}

            {items.length > 0 && (
              <div className="border-t border-black/10 pt-4 space-y-2.5">
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#5f5f5f]">
                  Detalle de productos ({items.length})
                </p>
                <ul className="divide-y divide-black/10">
                  {items.map((item) => {
                    const unitPrice = moneyToNumber(item.price);
                    const lineSubtotal =
                      item.subtotal !== undefined && item.subtotal !== null
                        ? moneyToNumber(item.subtotal)
                        : unitPrice * item.quantity;
                    return (
                      <li
                        key={`${item.productId}-${item.additionalInfo ?? ""}`}
                        className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-[13px]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111111]">
                            {item.productName}
                          </p>
                          <p className="text-[11.5px] text-[#5f5f5f] tabular-nums">
                            {item.quantity} × $
                            {unitPrice.toLocaleString("es-AR", {
                              minimumFractionDigits: 2,
                            })}
                          </p>
                          {item.additionalInfo && (
                            <p className="text-[11.5px] text-[#5f5f5f] mt-0.5">
                              {item.additionalInfo}
                            </p>
                          )}
                        </div>
                        <span className="font-semibold text-[#111111] tabular-nums shrink-0">
                          $
                          {lineSubtotal.toLocaleString("es-AR", {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {customFieldEntries.length > 0 && (
              <div className="border-t border-black/10 pt-4 space-y-2 text-[12.5px]">
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#5f5f5f]">
                  Campos personalizados
                </p>
                {customFieldEntries.map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-4">
                    <span className="text-[#5f5f5f]">{key}</span>
                    <span className="font-medium text-[#111111] text-right wrap-break-word">
                      {formatCustomFieldValue(value)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-black/10 pt-3 flex items-baseline justify-between">
              <span className="text-[13px] font-semibold text-[#5f5f5f]">
                Total
              </span>
              <span className="text-[22px] font-bold text-[#111111] tabular-nums">
                $
                {moneyToNumber(activeOrder.total).toLocaleString("es-AR", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>

        {(activeOrder.status === "PENDING" || !activeOrder.isPaid) && (
          <div className="t-modal-footer-bar">
            {!activeOrder.isPaid && (
              <button
                type="button"
                onClick={() => {
                  onPaymentToggle(activeOrder.id, true);
                  onClose();
                }}
                className="t-btn"
              >
                <FiCreditCard className="size-4" />
                Marcar como pagado
              </button>
            )}
            {activeOrder.status === "PENDING" && (
              <button
                type="button"
                onClick={() => {
                  onStatusChange(activeOrder.id, "COMPLETED");
                  onClose();
                }}
                className="t-btn-primary"
              >
                <FiCheck className="size-4" />
                Marcar como completada
              </button>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
