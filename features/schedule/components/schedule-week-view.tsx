"use client";

import { FiAlertTriangle, FiCalendar, FiMapPin } from "react-icons/fi";
import type { ServiceOrder } from "@/features/orders/orders.types";
import { getServiceOrderStatusLabel } from "@/features/orders/orders.utils";
import { getStatusPillClass, WEEKDAY_NAMES } from "../schedule.types";
import {
  buildGoogleMapsUrl,
  dateToKey,
  formatSpanishDate,
} from "../schedule.utils";
import { ScheduleNextVisitCard } from "./schedule-next-visit-card";
import { ScheduleUnscheduledPanel } from "./schedule-unscheduled-panel";

interface ScheduleWeekViewProps {
  weekDays: Date[];
  visibleWeekDays: Date[];
  todayKey: string;
  focusedDayKey: string | null;
  scheduledByDay: Map<string, ServiceOrder[]>;
  overlaps: Set<string>;
  nextUpcomingOrder: ServiceOrder | null;
  unscheduledOrders: ServiceOrder[];
  showUnscheduled: boolean;
  onToggleFocusedDay: (key: string) => void;
  onClearFocusedDay: () => void;
  onSelectOrder: (order: ServiceOrder) => void;
  onToggleShowUnscheduled: () => void;
  getOrderWhatsAppUrl: (order: ServiceOrder) => string;
}

export function ScheduleWeekView({
  weekDays,
  visibleWeekDays,
  todayKey,
  focusedDayKey,
  scheduledByDay,
  overlaps,
  nextUpcomingOrder,
  unscheduledOrders,
  showUnscheduled,
  onToggleFocusedDay,
  onClearFocusedDay,
  onSelectOrder,
  onToggleShowUnscheduled,
  getOrderWhatsAppUrl,
}: ScheduleWeekViewProps) {
  const hasVisibleVisits = visibleWeekDays.some(
    (day) => (scheduledByDay.get(dateToKey(day)) ?? []).length > 0,
  );

  return (
    <div className="grid grid-cols-1 gap-3.5 items-start lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="space-y-3.5 min-w-0">
        <div className="fc-daychips">
          {weekDays.map((day, idx) => {
            const key = dateToKey(day);
            const isToday = key === todayKey;
            const count = (scheduledByDay.get(key) ?? []).length;
            const isSelected = focusedDayKey === key;

            return (
              <button
                key={key}
                type="button"
                data-selected={isSelected}
                onClick={() => onToggleFocusedDay(key)}
                className="fc-daychip"
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isSelected ? "opacity-80" : "text-(--t-muted)"
                    }`}
                  >
                    {WEEKDAY_NAMES[idx]}
                  </span>
                  {count > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none tabular-nums ${
                        isSelected
                          ? "bg-white/20 text-current"
                          : "bg-(--t-side-accent) text-(--t-on-side-accent)"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[18px] font-semibold leading-none tabular-nums">
                    {day.getDate()}
                  </span>
                  {isToday && (
                    <span
                      className="size-1.5 rounded-full bg-(--t-side-accent)"
                      title="Hoy"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {focusedDayKey && (
          <div className="flex items-center justify-between px-1">
            <span className="text-[12.5px] font-semibold text-(--t-muted)">
              Mostrando un día seleccionado
            </span>
            <button
              type="button"
              onClick={onClearFocusedDay}
              className="t-link"
            >
              Ver toda la semana →
            </button>
          </div>
        )}

        <div
          data-card
          className="t-card rounded-[22px] divide-y divide-(--t-line)"
        >
          {!hasVisibleVisits ? (
            <div className="p-12 text-center space-y-2">
              <FiCalendar className="mx-auto text-(--t-faint) size-9" />
              <p className="text-[14px] text-(--t-muted)">
                No hay visitas programadas en este período
              </p>
            </div>
          ) : (
            visibleWeekDays.map((day) => {
              const key = dateToKey(day);
              const dayOrders = scheduledByDay.get(key) ?? [];
              if (dayOrders.length === 0) return null;
              const isToday = key === todayKey;

              return (
                <div key={key} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-(--t-text)">
                      {isToday ? "Hoy · " : ""}
                      {formatSpanishDate(day, {
                        weekday: "long",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                    <span className="text-[11.5px] font-semibold text-(--t-muted)">
                      {dayOrders.length}{" "}
                      {dayOrders.length === 1 ? "visita" : "visitas"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {dayOrders.map((order) => {
                      const hasOverlap = overlaps.has(order.id);
                      return (
                        <div
                          key={order.id}
                          className="rounded-2xl bg-(--t-card-2) p-3.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectOrder(order)}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[12.5px] font-bold text-(--t-text)">
                                {order.preferredTime || "Horario libre"}
                              </span>
                              <span
                                className={`t-pill t-pill-dot ${getStatusPillClass(order.status)}`}
                              >
                                {getServiceOrderStatusLabel(order.status)}
                              </span>
                              {hasOverlap && (
                                <span className="t-pill t-pill-warn">
                                  <FiAlertTriangle className="size-3" />
                                  Horario superpuesto
                                </span>
                              )}
                            </div>
                            <p className="text-[14px] font-semibold text-(--t-text) mt-1 truncate">
                              {order.serviceName} · {order.customerName}
                            </p>
                            {order.customerAddress && (
                              <p className="text-[12px] text-(--t-muted) truncate">
                                {order.customerAddress}
                              </p>
                            )}
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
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
                            <button
                              type="button"
                              onClick={() => onSelectOrder(order)}
                              className="t-btn-sm"
                            >
                              Gestionar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <aside className="space-y-4">
        <ScheduleNextVisitCard
          order={nextUpcomingOrder}
          getOrderWhatsAppUrl={getOrderWhatsAppUrl}
          onSelectOrder={onSelectOrder}
        />

        <ScheduleUnscheduledPanel
          variant="compact"
          orders={unscheduledOrders}
          showUnscheduled={showUnscheduled}
          onToggleShow={onToggleShowUnscheduled}
          onSelectOrder={onSelectOrder}
        />
      </aside>
    </div>
  );
}
