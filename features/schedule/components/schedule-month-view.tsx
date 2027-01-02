"use client";

import type { ServiceOrder } from "@/features/orders/orders.types";
import { getEventAccentClass, WEEKDAY_NAMES } from "../schedule.types";
import type { MonthGridCell } from "../schedule.utils";

interface ScheduleMonthViewProps {
  monthCells: MonthGridCell[];
  todayKey: string;
  scheduledByDay: Map<string, ServiceOrder[]>;
  onSelectOrder: (order: ServiceOrder) => void;
  onOpenDayInWeek: (date: Date) => void;
}

export function ScheduleMonthView({
  monthCells,
  todayKey,
  scheduledByDay,
  onSelectOrder,
  onOpenDayInWeek,
}: ScheduleMonthViewProps) {
  return (
    <div className="space-y-2">
      <div className="hidden md:grid grid-cols-7 text-center text-[11.5px] font-bold uppercase tracking-wider text-(--t-muted) px-1">
        {WEEKDAY_NAMES.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>

      <div className="fc-cal-month rounded-[22px]!">
        {monthCells.map((cell) => {
          const isToday = cell.key === todayKey;
          const dayOrders = scheduledByDay.get(cell.key) ?? [];

          return (
            <div
              key={cell.key}
              className={`min-h-28 p-2.5 border-r border-b border-(--t-line) flex flex-col gap-1 ${
                !cell.inMonth ? "opacity-45 bg-(--t-card-2)" : ""
              } ${
                isToday
                  ? "bg-[color-mix(in_oklab,var(--t-side-accent)_16%,var(--t-card))]"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center justify-center rounded-full text-[11.5px] font-bold tabular-nums size-6 ${
                    isToday
                      ? "bg-(--t-primary) text-(--t-on-primary)"
                      : "text-(--t-text)"
                  }`}
                >
                  {cell.date.getDate()}
                </span>
                {dayOrders.length > 0 && (
                  <span className="t-badge h-5! min-w-5! px-1.5! text-[10px]! tabular-nums">
                    {dayOrders.length}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {dayOrders.slice(0, 3).map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => onSelectOrder(order)}
                    className={`w-full text-left px-1.5 py-1 rounded-md text-[11px] font-semibold truncate border-l-2 cursor-pointer transition-opacity hover:opacity-85 ${getEventAccentClass(order.status)}`}
                  >
                    {order.preferredTime ? `${order.preferredTime} ` : ""}
                    {order.customerName}
                  </button>
                ))}
                {dayOrders.length > 3 && (
                  <button
                    type="button"
                    onClick={() => onOpenDayInWeek(cell.date)}
                    className="text-[11px] font-semibold text-(--t-primary-ink) px-1 hover:underline"
                  >
                    +{dayOrders.length - 3} más
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
