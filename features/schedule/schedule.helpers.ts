import type { ServiceOrder } from "@/features/orders/orders.types";
import { getServiceOrderStatusLabel } from "@/features/orders/orders.utils";
import { downloadCsv, downloadStructuredCsv } from "@/shared/utils/csv-export";
import type { ExportFormat } from "@/shared/utils/server-export";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";
import type { ScheduleEventItem } from "./hooks/use-schedule";
import type {
  ChronologicalDayGroup,
  ScheduleMetrics,
  ScheduleView,
} from "./schedule.types";
import {
  dateToKey,
  formatSpanishMonthYear,
  normalizeDateKey,
} from "./schedule.utils";

export function parseInitialView(param: string | null): ScheduleView {
  return param === "month" ||
    param === "year" ||
    param === "list" ||
    param === "week"
    ? param
    : "week";
}

export function parseInitialAnchorDate(param: string | null): Date {
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) {
    const parsed = new Date(`${param}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function shiftAnchorDate(
  prev: Date,
  view: ScheduleView,
  direction: -1 | 1,
): Date {
  if (view === "year") {
    return new Date(prev.getFullYear() + direction, prev.getMonth(), 1);
  }
  if (view === "month") {
    return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
  }
  const next = new Date(prev);
  next.setDate(prev.getDate() + direction * 7);
  return next;
}

export function computeScheduleRange(anchorDate: Date): {
  rangeFrom: Date;
  rangeTo: Date;
} {
  const start = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    1,
    0,
    0,
    0,
    0,
  );
  start.setDate(start.getDate() - 7);
  const end = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth() + 1,
    7,
    23,
    59,
    59,
    999,
  );
  return { rangeFrom: start, rangeTo: end };
}

export function mergeScheduleOrders(
  serviceOrders: ServiceOrder[],
  scheduleEvents: ScheduleEventItem[],
  view: ScheduleView,
): ServiceOrder[] {
  if (view === "year" || scheduleEvents.length === 0) return serviceOrders;
  const byId = new Map<string, ServiceOrder>(
    serviceOrders.map((o) => [o.id, o]),
  );
  for (const ev of scheduleEvents) {
    if (ev.type !== "SERVICE") continue;
    const existing = byId.get(ev.id);
    if (existing) {
      byId.set(ev.id, {
        ...existing,
        preferredDate: ev.preferredDate,
        preferredTime: ev.preferredTime,
        status: ev.status,
        isPaid: ev.isPaid,
      });
    }
  }
  return Array.from(byId.values());
}

export function groupServiceOrdersByPreferredDate(
  filteredOrders: ServiceOrder[],
): {
  scheduledByDay: Map<string, ServiceOrder[]>;
  unscheduledOrders: ServiceOrder[];
} {
  const byDay = new Map<string, ServiceOrder[]>();
  const noDate: ServiceOrder[] = [];

  for (const order of filteredOrders) {
    const key = normalizeDateKey(order.preferredDate);
    if (!key) {
      if (order.status !== "CANCELLED") noDate.push(order);
      continue;
    }
    const list = byDay.get(key);
    if (list) list.push(order);
    else byDay.set(key, [order]);
  }

  for (const list of byDay.values()) {
    list.sort((a, b) =>
      (a.preferredTime ?? "99:99").localeCompare(b.preferredTime ?? "99:99"),
    );
  }

  return { scheduledByDay: byDay, unscheduledOrders: noDate };
}

export function buildChronologicalGroups(
  scheduledByDay: Map<string, ServiceOrder[]>,
): ChronologicalDayGroup[] {
  return Array.from(scheduledByDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dayKey, items]) => ({
      dayKey,
      date: new Date(`${dayKey}T00:00:00`),
      items,
    }));
}

export function findNextUpcomingOrder(
  groups: ChronologicalDayGroup[],
  todayKey: string,
): ServiceOrder | null {
  const active = groups
    .filter((g) => g.dayKey >= todayKey)
    .flatMap((g) => g.items)
    .filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED");
  return active[0] ?? null;
}

export function computeScheduleMetrics(
  orders: ServiceOrder[],
  weekDays: Date[],
  todayKey: string,
): ScheduleMetrics {
  const weekKeys = new Set(weekDays.map(dateToKey));
  let todayCount = 0;
  let weekCount = 0;
  let unscheduledCount = 0;
  let completedCount = 0;

  for (const o of orders) {
    if (o.status === "COMPLETED") completedCount += 1;
    if (o.status === "CANCELLED") continue;
    const key = normalizeDateKey(o.preferredDate);
    if (!key) {
      unscheduledCount += 1;
    } else {
      if (key === todayKey) todayCount += 1;
      if (weekKeys.has(key)) weekCount += 1;
    }
  }

  return { todayCount, weekCount, unscheduledCount, completedCount };
}

export function computeYearMonthCounts(
  filteredOrders: ServiceOrder[],
  anchorYear: number,
): { yearMonthCounts: number[]; yearTotalCount: number } {
  const counts = Array.from({ length: 12 }, () => 0);
  let total = 0;
  const yearPrefix = `${anchorYear}-`;
  for (const order of filteredOrders) {
    const key = normalizeDateKey(order.preferredDate);
    if (!key?.startsWith(yearPrefix)) continue;
    const monthIdx = Number(key.slice(5, 7)) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      counts[monthIdx] += 1;
      total += 1;
    }
  }
  return { yearMonthCounts: counts, yearTotalCount: total };
}

export function formatScheduleRangeLabel(
  view: ScheduleView,
  anchorYear: number,
  anchorDate: Date,
  weekDays: Date[],
): string {
  if (view === "year") return String(anchorYear);
  if (view === "month") return formatSpanishMonthYear(anchorDate);
  const first = weekDays[0];
  const last = weekDays[6];
  const startText = first.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
  });
  const endText = last.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${startText} – ${endText}`;
}

const SCHEDULE_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "orderNumber", label: "Orden", type: "text", width: 16 },
  { key: "preferredDate", label: "Fecha", type: "date" },
  { key: "preferredTime", label: "Horario", type: "text", width: 14 },
  { key: "serviceName", label: "Servicio", type: "text", width: 26 },
  { key: "customerName", label: "Cliente", type: "text", width: 24 },
  { key: "customerPhone", label: "Celular", type: "text", width: 18 },
  { key: "customerAddress", label: "Dirección", type: "text", width: 28 },
  { key: "status", label: "Estado", type: "text", width: 16 },
  { key: "isPaid", label: "Pagado", type: "boolean" },
];

export function exportSchedule(
  filteredOrders: ServiceOrder[],
  format: ExportFormat = "xlsx",
): void {
  const rows = filteredOrders.map((o) => ({
    orderNumber: o.orderNumber,
    preferredDate: o.preferredDate ?? "Sin fecha",
    preferredTime: o.preferredTime ?? "Sin horario",
    serviceName: o.serviceName,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerAddress: o.customerAddress ?? "",
    status: getServiceOrderStatusLabel(o.status),
    isPaid: o.isPaid,
  }));

  if (format === "xlsx") {
    const scheduledCount = filteredOrders.filter((o) =>
      Boolean(o.preferredDate),
    ).length;
    const paidCount = filteredOrders.filter((o) => o.isPaid).length;
    downloadXlsx({
      filename: "agenda-tecnica-fiber-connect.xlsx",
      title: "Agenda técnica",
      subtitle: `${rows.length} visitas exportadas`,
      sheetName: "Agenda",
      columns: SCHEDULE_EXPORT_COLUMNS,
      rows,
      includeSummarySheet: true,
      metadata: [
        { label: "Con fecha programada", value: scheduledCount },
        { label: "Sin fecha", value: filteredOrders.length - scheduledCount },
        { label: "Pagadas", value: paidCount },
      ],
    });
  } else {
    downloadStructuredCsv({
      filename: "agenda-tecnica-fiber-connect.csv",
      columns: SCHEDULE_EXPORT_COLUMNS,
      rows,
    });
  }
}

export function exportScheduleCsv(filteredOrders: ServiceOrder[]): void {
  downloadCsv(
    "agenda-tecnica-fiber-connect.csv",
    [
      "Orden",
      "Fecha",
      "Horario",
      "Servicio",
      "Cliente",
      "Celular",
      "Dirección",
      "Estado",
      "Pago",
    ],
    filteredOrders.map((o) => [
      o.orderNumber,
      o.preferredDate ?? "Sin fecha",
      o.preferredTime ?? "Sin horario",
      o.serviceName,
      o.customerName,
      o.customerPhone,
      o.customerAddress ?? "",
      getServiceOrderStatusLabel(o.status),
      o.isPaid ? "Pagado" : "Pendiente",
    ]),
  );
}
