"use client";

import type { ServiceOrder } from "@/features/orders/orders.types";
import { WEEKDAY_INITIALS } from "../schedule.types";
import type { YearMonthData } from "../schedule.utils";

interface ScheduleYearViewProps {
  anchorYear: number;
  yearMonths: YearMonthData[];
  yearMonthCounts: number[];
  todayKey: string;
  scheduledByDay: Map<string, ServiceOrder[]>;
  onSelectMonth: (month: number) => void;
  onSelectDay: (date: Date, dayKey: string) => void;
}

export function ScheduleYearView({
  anchorYear,
  yearMonths,
  yearMonthCounts,
  todayKey,
  scheduledByDay,
  onSelectMonth,
  onSelectDay,
}: ScheduleYearViewProps) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {yearMonths.map((monthData) => {
        const isCurrentMonth =
          currentYear === anchorYear && currentMonth === monthData.month;
        const monthCount = yearMonthCounts[monthData.month] ?? 0;

        return (
          <div
            key={monthData.month}
            data-card
            className={`t-card rounded-[22px] p-4 sm:p-5 space-y-3 ${
              isCurrentMonth ? "ring-1 ring-(--t-primary)/40" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelectMonth(monthData.month)}
                className="text-[14.5px] font-semibold text-(--t-text) hover:text-(--t-primary-ink) cursor-pointer transition-colors"
              >
                {monthData.name}
              </button>
              {monthCount > 0 && (
                <span className="t-badge t-badge-accent tabular-nums">
                  {monthCount}
                </span>
              )}
            </div>

            <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase text-(--t-faint)">
              {WEEKDAY_INITIALS.map((initial) => (
                <span key={initial}>{initial}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1 text-center">
              {monthData.cells.map((cell) => {
                if (!cell.inMonth) {
                  return (
                    <span key={cell.key} aria-hidden="true" className="h-7" />
                  );
                }

                const isToday = cell.key === todayKey;
                const dayOrders = scheduledByDay.get(cell.key) ?? [];
                const hasOrders = dayOrders.length > 0;
                const countLabel = hasOrders
                  ? `${dayOrders.length} ${dayOrders.length === 1 ? "visita" : "visitas"}`
                  : "Sin visitas";

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => onSelectDay(cell.date, cell.key)}
                    title={`${cell.date.getDate()} de ${monthData.name.toLowerCase()} · ${countLabel}`}
                    aria-label={`${cell.date.getDate()} de ${monthData.name.toLowerCase()}, ${countLabel}`}
                    className={`relative h-7 w-7 mx-auto rounded-full flex items-center justify-center text-[11.5px] transition-colors cursor-pointer ${
                      isToday
                        ? "bg-(--t-primary) text-(--t-on-primary) font-bold"
                        : hasOrders
                          ? "bg-(--t-primary-soft) text-(--t-primary-ink) font-semibold hover:opacity-85"
                          : "text-(--t-text) hover:bg-(--t-hover)"
                    }`}
                  >
                    {cell.date.getDate()}
                    {isToday && hasOrders && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 size-1 rounded-full bg-current"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
