"use client";

import gsap from "gsap";
import Image from "next/image";
import { useId, useLayoutEffect, useRef } from "react";
import { FiCheck, FiCreditCard, FiPlay, FiX } from "react-icons/fi";
import type {
  ServiceOrder,
  ServiceOrderStatus,
} from "@/features/orders/orders.types";
import { getServiceOrderStatusLabel } from "@/features/orders/orders.utils";
import ModalDialog from "@/shared/ui/modal-dialog";
import { moneyToNumber } from "@/shared/utils/money";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

interface ServiceOrderDetailModalProps {
  order: ServiceOrder;
  onClose: () => void;
  onStatusChange: (orderId: string, status: ServiceOrderStatus) => void;
  onPaymentToggle: (orderId: string, isPaid: boolean) => void;
}

export default function ServiceOrderDetailModal({
  order,
  onClose,
  onStatusChange,
  onPaymentToggle,
}: ServiceOrderDetailModalProps) {
  const titleId = useId();
  const drawerRef = useRef<HTMLDivElement>(null);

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
              Solicitud #{order.orderNumber}
            </h2>
            <p className="text-[12.5px] text-(--t-muted) mt-0.5">
              {order.serviceName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[10px] flex items-center justify-center text-(--t-muted) transition-colors size-8 hover:text-(--t-text) hover:bg-(--t-card-2)"
            aria-label="Cerrar detalles de la solicitud de servicio"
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
                    Orden de servicio técnico
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#5f5f5f]">
                  SOLICITUD
                </p>
                <p className="text-[13.5px] font-bold text-[#111111]">
                  #{order.orderNumber}
                </p>
                {order.isPaid && <span className="t-stamp mt-1.5">PAGADO</span>}
              </div>
            </div>

            <div className="border-t border-black/10 pt-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Servicio</span>
                <span className="font-semibold text-[#111111] text-right">
                  {order.serviceName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Cliente</span>
                <span className="font-semibold text-[#111111] text-right">
                  {order.customerName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Celular</span>
                <span className="font-medium text-[#111111] text-right">
                  {order.customerPhone || "-"}
                </span>
              </div>
              {order.customerAddress && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5f5f5f]">Dirección</span>
                  <span className="font-medium text-[#111111] text-right">
                    {order.customerAddress}
                  </span>
                </div>
              )}
              {(order.preferredDate || order.preferredTime) && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5f5f5f]">Preferencia</span>
                  <span className="font-medium text-[#111111] text-right">
                    {[order.preferredDate, order.preferredTime]
                      .filter(Boolean)
                      .join(" ")}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Estado</span>
                <span className="font-semibold text-[#111111]">
                  {getServiceOrderStatusLabel(order.status)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#5f5f5f]">Fecha</span>
                <span className="font-medium text-[#111111] text-right">
                  {new Date(order.createdAt).toLocaleString("es-AR")}
                </span>
              </div>
            </div>

            {order.message && (
              <div className="rounded-[10px] bg-black/4 p-3 text-[12.5px] text-[#111111]">
                <p className="font-semibold text-[#5f5f5f] mb-0.5">Mensaje</p>
                <p>{order.message}</p>
              </div>
            )}

            <div className="border-t border-black/10 pt-3 flex items-baseline justify-between">
              <span className="text-[13px] font-semibold text-[#5f5f5f]">
                Importe registrado
              </span>
              <span className="text-[20px] font-bold text-[#111111] tabular-nums">
                {moneyToNumber(order.total) > 0
                  ? `$${moneyToNumber(order.total).toLocaleString("es-AR")}`
                  : "A cotizar"}
              </span>
            </div>
          </div>
        </div>

        {(order.status === "PENDING" ||
          order.status === "PROCESSING" ||
          !order.isPaid) && (
          <div className="t-modal-footer-bar">
            {!order.isPaid && (
              <button
                type="button"
                onClick={() => {
                  onPaymentToggle(order.id, true);
                  onClose();
                }}
                className="t-btn"
              >
                <FiCreditCard className="size-4" />
                Marcar como pagado
              </button>
            )}
            {order.status === "PENDING" && (
              <button
                type="button"
                onClick={() => {
                  onStatusChange(order.id, "PROCESSING");
                  onClose();
                }}
                className="t-btn-primary"
              >
                <FiPlay className="size-4" />
                Iniciar trabajo
              </button>
            )}
            {order.status === "PROCESSING" && (
              <button
                type="button"
                onClick={() => {
                  onStatusChange(order.id, "COMPLETED");
                  onClose();
                }}
                className="t-btn-primary"
              >
                <FiCheck className="size-4" />
                Marcar como completado
              </button>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
