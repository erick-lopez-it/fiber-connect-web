"use client";

import type { ServiceOrder } from "@/features/orders/orders.types";
import { getServiceOrderStatusLabel } from "@/features/orders/orders.utils";
import { getStatusPillClass } from "../schedule.types";

interface ScheduleUnscheduledPanelProps {
  orders: ServiceOrder[];
  showUnscheduled: boolean;
  onToggleShow: () => void;
  onSelectOrder: (order: ServiceOrder) => void;
  variant?: "compact" | "full";
}

export function ScheduleUnscheduledPanel({
  orders,
  showUnscheduled,
  onToggleShow,
  onSelectOrder,
  variant = "full",
}: ScheduleUnscheduledPanelProps) {
  if (orders.length === 0) return null;

  if (variant === "compact") {
    return (
      <div data-card className="t-card rounded-[22px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-[14px] font-semibold text-(--t-text) truncate">
              Sin fecha
            </p>
            <span className="t-badge tabular-nums">{orders.length}</span>
          </div>
          <button type="button" onClick={onToggleShow} className="t-link">
            {showUnscheduled ? "Ocultar" : "Ver"}
          </button>
        </div>
        {showUnscheduled && (
          <div className="space-y-2">
            {orders.slice(0, 5).map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => onSelectOrder(order)}
                className="w-full text-left rounded-xl bg-(--t-card-2) p-3 space-y-0.5 hover:bg-(--t-well) cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-(--t-text)">
                    #{order.orderNumber}
                  </span>
                  <span
                    className={`t-pill t-pill-dot ${getStatusPillClass(order.status)}`}
                  >
                    {getServiceOrderStatusLabel(order.status)}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-(--t-text) truncate">
                  {order.serviceName}
                </p>
                <p className="text-[11.5px] text-(--t-muted) truncate">
                  {order.customerName}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-card className="t-card rounded-[22px] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-(--t-text)">
              Solicitudes sin fecha preferida
            </h3>
            <span className="t-badge tabular-nums">{orders.length}</span>
          </div>
          <p className="text-[12px] text-(--t-muted) mt-0.5">
            Coordiná día y horario con el cliente antes de asignar técnico
          </p>
        </div>
        <button type="button" onClick={onToggleShow} className="t-btn-sm">
          {showUnscheduled ? "Ocultar" : "Mostrar"}
        </button>
      </div>

      {showUnscheduled && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onSelectOrder(order)}
              className="text-left rounded-2xl bg-(--t-card-2) p-3.5 space-y-1.5 transition-colors hover:bg-(--t-well) cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-bold text-(--t-text)">
                  #{order.orderNumber}
                </span>
                <span
                  className={`t-pill t-pill-dot ${getStatusPillClass(order.status)}`}
                >
                  {getServiceOrderStatusLabel(order.status)}
                </span>
              </div>
              <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                {order.serviceName}
              </p>
              <p className="text-[12px] text-(--t-muted) truncate">
                {order.customerName} · {order.customerPhone}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
