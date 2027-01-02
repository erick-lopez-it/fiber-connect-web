import type { ServiceOrder } from "@/features/orders/orders.types";

export function normalizeDateKey(
  dateStr: string | null | undefined,
): string | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const isoDateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (isoDateMatch) return isoDateMatch[1];
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dateToKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getStartOfWeek(anchorDate: Date): Date {
  const copy = new Date(anchorDate);
  copy.setHours(0, 0, 0, 0);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function getWeekDays(anchorDate: Date): Date[] {
  const start = getStartOfWeek(anchorDate);
  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    return d;
  });
}

export interface MonthGridCell {
  date: Date;
  inMonth: boolean;
  key: string;
}

export function getMonthGridDays(year: number, month: number): MonthGridCell[] {
  const firstOfMonth = new Date(year, month, 1);
  const start = getStartOfWeek(firstOfMonth);
  const lastOfMonth = new Date(year, month + 1, 0);
  const totalSpanDays =
    Math.round((lastOfMonth.getTime() - start.getTime()) / 86400000) + 1;
  const totalCells = totalSpanDays > 35 ? 42 : 35;

  return Array.from({ length: totalCells }, (_, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    return {
      date: d,
      inMonth: d.getMonth() === month,
      key: dateToKey(d),
    };
  });
}

export function findScheduleOverlaps(orders: ServiceOrder[]): Set<string> {
  const buckets = new Map<string, string[]>();
  for (const order of orders) {
    if (order.status === "CANCELLED") continue;
    const dateKey = normalizeDateKey(order.preferredDate);
    const timeKey = order.preferredTime?.trim().toLowerCase();
    if (!dateKey || !timeKey) continue;
    const slotKey = `${dateKey}__${timeKey}`;
    const list = buckets.get(slotKey);
    if (list) list.push(order.id);
    else buckets.set(slotKey, [order.id]);
  }

  const overlaps = new Set<string>();
  for (const ids of buckets.values()) {
    if (ids.length > 1) {
      for (const id of ids) overlaps.add(id);
    }
  }
  return overlaps;
}

export function buildGoogleMapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function capitalizeFirst(value: string): string {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatSpanishDate(
  date: Date,
  options: Intl.DateTimeFormatOptions,
): string {
  return capitalizeFirst(date.toLocaleDateString("es-AR", options));
}

export function formatSpanishMonthYear(date: Date): string {
  return formatSpanishDate(date, { month: "long", year: "numeric" });
}

export interface YearMonthData {
  month: number;
  name: string;
  cells: MonthGridCell[];
}

export function getYearMonths(year: number): YearMonthData[] {
  return Array.from({ length: 12 }, (_, month) => ({
    month,
    name: formatSpanishDate(new Date(year, month, 1), { month: "long" }),
    cells: getMonthGridDays(year, month),
  }));
}
