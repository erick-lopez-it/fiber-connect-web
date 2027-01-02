import type {
  ServiceOrder,
  ServiceOrderStatus,
} from "@/features/orders/orders.types";

export type ScheduleView = "week" | "month" | "year" | "list";
export type StatusFilter = "ALL" | ServiceOrderStatus;

export interface ScheduleMetrics {
  todayCount: number;
  weekCount: number;
  unscheduledCount: number;
  completedCount: number;
}

export interface ChronologicalDayGroup {
  dayKey: string;
  date: Date;
  items: ServiceOrder[];
}

export interface RescheduleFormInput {
  date: string;
  time: string;
  tech: string;
}

export const WEEKDAY_NAMES = [
  "Lun",
  "Mar",
  "Mié",
  "Jue",
  "Vie",
  "Sáb",
  "Dom",
] as const;

export const WEEKDAY_INITIALS = ["L", "M", "X", "J", "V", "S", "D"] as const;

export const STATUS_FILTER_OPTIONS = [
  { id: "ALL", label: "Todas" },
  { id: "PENDING", label: "Pendientes" },
  { id: "CONFIRMED", label: "Confirmadas" },
  { id: "PROCESSING", label: "En proceso" },
  { id: "COMPLETED", label: "Completadas" },
] as const;

export const VIEW_OPTIONS = [
  { id: "week", label: "Semana" },
  { id: "month", label: "Mes" },
  { id: "year", label: "Año" },
  { id: "list", label: "Lista" },
] as const;

export const DRAWER_STATUS_ACTIONS = [
  "CONFIRMED",
  "PROCESSING",
  "COMPLETED",
  "CANCELLED",
] as const;

export function getEventAccentClass(status: ServiceOrderStatus): string {
  switch (status) {
    case "COMPLETED":
      return "border-l-(--t-good)! bg-(--t-good-soft)!";
    case "PENDING":
      return "border-l-(--t-warn)! bg-(--t-warn-soft)!";
    case "CANCELLED":
      return "border-l-(--t-bad)! bg-(--t-bad-soft)! opacity-70";
    case "CONFIRMED":
    case "PROCESSING":
      return "border-l-(--t-primary)! bg-(--t-primary-soft)!";
    default:
      return "";
  }
}

export function getStatusPillClass(status: ServiceOrderStatus): string {
  switch (status) {
    case "COMPLETED":
      return "t-pill-good";
    case "PENDING":
      return "t-pill-warn";
    case "CANCELLED":
      return "t-pill-bad";
    case "CONFIRMED":
    case "PROCESSING":
      return "t-pill-primary";
    default:
      return "t-pill-neutral";
  }
}
