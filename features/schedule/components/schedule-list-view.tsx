"use client";

import {
  FiAlertTriangle,
  FiCalendar,
  FiMapPin,
  FiMessageCircle,
} from "react-icons/fi";
import type { ServiceOrder } from "@/features/orders/orders.types";
import { getServiceOrderStatusLabel } from "@/features/orders/orders.utils";
import {
  type ChronologicalDayGroup,
  getStatusPillClass,
} from "../schedule.types";
import { buildGoogleMapsUrl, formatSpanishDate } from "../schedule.utils";

interface ScheduleListViewProps {
  groups: ChronologicalDayGroup[];
  todayKey: string;
  overlaps: Set<string>;
  getOrderWhatsAppUrl: (order: ServiceOrder) => string;
  onSelectOrder: (order: ServiceOrder) => void;
}

export function ScheduleListView({
  groups,
  todayKey,
  overlaps,
  getOrderWhatsAppUrl,
  onSelectOrder,
}: ScheduleListViewProps) {
  return (
    <div className="space-y-3.5">
      {groups.length === 0 ? (
        <div
          data-card
          className="t-card rounded-[22px] p-12 text-center space-y-2"
        >
          <FiCalendar className="mx-auto text-(--t-faint) size-10" />
          <p className="text-[14px] text-(--t-muted)">
            No hay instalaciones con fecha programada para este filtro.
          </p>
        </div>
      ) : (
        groups.map((group) => (
          <div
            key={group.dayKey}
            data-card
            className="t-card rounded-[22px] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-(--t-line) pb-2.5">
              <h3 className="text-[14px] font-semibold text-(--t-text)">
                {group.dayKey === todayKey ? "Hoy · " : ""}
                {formatSpanishDate(group.date, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </h3>
              <span className="t-pill t-pill-neutral">
                {group.items.length}{" "}
                {group.items.length === 1 ? "visita" : "visitas"}
              </span>
            </div>

            <div className="divide-y divide-(--t-line)">
              {group.items.map((order) => (
                <div
                  key={order.id}
                  className="py-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="t-pill t-pill-primary">
                        {order.preferredTime || "Horario a coordinar"}
                      </span>
                      <span
                        className={`t-pill t-pill-dot ${getStatusPillClass(order.status)}`}
                      >
                        {getServiceOrderStatusLabel(order.status)}
                      </span>
                      {overlaps.has(order.id) && (
                        <span className="t-pill t-pill-warn">
                          <FiAlertTriangle className="size-3" />
                          Solapamiento
                        </span>
                      )}
                    </div>
                    <p className="text-[14px] font-semibold text-(--t-text)">
                      {order.serviceName} · #{order.orderNumber}
                    </p>
                    <p className="text-[12.5px] text-(--t-muted)">
                      {order.customerName} · {order.customerPhone}
                      {order.customerAddress
                        ? ` · ${order.customerAddress}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {order.customerAddress && (
                      <a
                        href={buildGoogleMapsUrl(order.customerAddress)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="t-btn-sm"
                      >
                        <FiMapPin className="size-3.5" />
                        Mapa
                      </a>
                    )}
                    <a
                      href={getOrderWhatsAppUrl(order)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t-btn-sm text-(--t-good)"
                    >
                      <FiMessageCircle className="size-3.5" />
                      Avisar
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order)}
                      className="t-btn-sm"
                    >
                      Gestionar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
