"use client";

import { FiClock, FiMessageCircle } from "react-icons/fi";
import type { ServiceOrder } from "@/features/orders/orders.types";

interface ScheduleNextVisitCardProps {
  order: ServiceOrder | null;
  getOrderWhatsAppUrl: (order: ServiceOrder) => string;
  onSelectOrder: (order: ServiceOrder) => void;
}

export function ScheduleNextVisitCard({
  order,
  getOrderWhatsAppUrl,
  onSelectOrder,
}: ScheduleNextVisitCardProps) {
  return (
    <div
      data-card
      className="t-card-deep rounded-[22px] p-4 sm:p-5 space-y-3.5"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiClock className="size-4" />
          </span>
          <h3 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
            Próxima visita
          </h3>
        </div>
        {order && (
          <span className="t-badge t-badge-accent shrink-0">
            #{order.orderNumber}
          </span>
        )}
      </div>

      {order ? (
        <>
          <div>
            <p className="text-[30px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
              {order.preferredTime || "A coordinar"}
            </p>
            <p className="text-[12.5px] font-medium text-(--t-muted) mt-1.5 tabular-nums">
              {order.preferredDate}
            </p>
          </div>
          <div className="pt-3 border-t border-(--t-line) space-y-0.5">
            <p className="text-[14px] font-semibold text-(--t-text) truncate">
              {order.serviceName}
            </p>
            <p className="text-[12.5px] text-(--t-muted) truncate">
              {order.customerName}
            </p>
            {order.customerAddress && (
              <p className="text-[12px] text-(--t-muted) opacity-85 truncate">
                {order.customerAddress}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={getOrderWhatsAppUrl(order)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-[34px] px-3.5 rounded-full text-[12.5px] font-semibold bg-(--t-side-accent) text-(--t-on-side-accent) transition-opacity hover:opacity-90"
            >
              <FiMessageCircle className="size-3.5" />
              Avisar técnico
            </a>
            <button
              type="button"
              onClick={() => onSelectOrder(order)}
              className="inline-flex items-center justify-center gap-1.5 h-[34px] px-3.5 rounded-full text-[12.5px] font-semibold bg-(--t-card-2) text-(--t-text) ring-1 ring-(--t-line-2) transition-colors hover:bg-(--t-hover) cursor-pointer"
            >
              Ver ficha
            </button>
          </div>
        </>
      ) : (
        <p className="text-[13px] text-(--t-muted) py-2">
          Sin visitas próximas programadas
        </p>
      )}
    </div>
  );
}
