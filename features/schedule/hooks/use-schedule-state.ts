"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useServiceOrders } from "@/features/orders/hooks/use-service-orders";
import type { ServiceOrder } from "@/features/orders/orders.types";
import { useSchedule } from "@/features/schedule/hooks/use-schedule";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { useToast } from "@/shared/ui/toast-provider";
import type { ExportFormat } from "@/shared/utils/server-export";
import {
  buildChronologicalGroups,
  computeScheduleMetrics,
  computeScheduleRange,
  computeYearMonthCounts,
  exportSchedule,
  exportScheduleCsv,
  findNextUpcomingOrder,
  formatScheduleRangeLabel,
  groupServiceOrdersByPreferredDate,
  mergeScheduleOrders,
  parseInitialAnchorDate,
  parseInitialView,
  shiftAnchorDate,
} from "../schedule.helpers";
import type { ScheduleView, StatusFilter } from "../schedule.types";
import {
  dateToKey,
  findScheduleOverlaps,
  getMonthGridDays,
  getWeekDays,
  getYearMonths,
} from "../schedule.utils";
import { useScheduleActions } from "./use-schedule-actions";

export function useScheduleState() {
  const searchParams = useSearchParams();
  const {
    orders: serviceOrders,
    loading: serviceLoading,
    error: serviceError,
    refetch: refetchServiceOrders,
    updateStatus,
    updatePaymentStatus,
  } = useServiceOrders();
  const { notifications, showSuccess, showError, removeNotification } =
    useToast();

  const [view, setView] = useState<ScheduleView>(() =>
    parseInitialView(searchParams.get("view")),
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [anchorDate, setAnchorDate] = useState<Date>(() =>
    parseInitialAnchorDate(searchParams.get("date")),
  );
  const [focusedDayKey, setFocusedDayKey] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<ServiceOrder | null>(null);
  const [showUnscheduled, setShowUnscheduled] = useState(true);

  const anchorDateKey = dateToKey(anchorDate);
  useUrlQuerySync(
    { view, date: anchorDateKey },
    { view: "week", date: dateToKey(new Date()) },
  );

  const { rangeFrom, rangeTo } = useMemo(
    () => computeScheduleRange(anchorDate),
    [anchorDate],
  );

  const {
    events: scheduleEvents,
    overlaps: scheduleOverlaps,
    loading: scheduleLoading,
    error: scheduleError,
    refetch: refetchSchedule,
    reschedule,
  } = useSchedule(rangeFrom, rangeTo, view !== "year");

  const loading = serviceLoading && scheduleLoading;
  const error = serviceError ?? scheduleError ?? null;

  const refetch = useCallback(async () => {
    refetchSchedule();
    await refetchServiceOrders();
  }, [refetchSchedule, refetchServiceOrders]);

  const actions = useScheduleActions({
    updateStatus,
    updatePaymentStatus,
    reschedule,
    refetch,
    refetchServiceOrders,
    setSelectedOrder,
    showSuccess,
    showError,
  });

  const todayKey = useMemo(() => dateToKey(new Date()), []);
  const anchorYear = anchorDate.getFullYear();
  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const monthCells = useMemo(
    () => getMonthGridDays(anchorYear, anchorDate.getMonth()),
    [anchorYear, anchorDate],
  );
  const yearMonths = useMemo(() => getYearMonths(anchorYear), [anchorYear]);

  const orders = useMemo(
    () => mergeScheduleOrders(serviceOrders ?? [], scheduleEvents, view),
    [serviceOrders, scheduleEvents, view],
  );

  const overlaps = useMemo(() => {
    if (view !== "year" && scheduleOverlaps.length > 0) {
      return new Set(scheduleOverlaps.flatMap((ov) => ov.orderIds));
    }
    return findScheduleOverlaps(orders);
  }, [orders, scheduleOverlaps, view]);

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) =>
        statusFilter === "ALL" ? true : o.status === statusFilter,
      ),
    [orders, statusFilter],
  );

  const { scheduledByDay, unscheduledOrders } = useMemo(
    () => groupServiceOrdersByPreferredDate(filteredOrders),
    [filteredOrders],
  );

  const metrics = useMemo(
    () => computeScheduleMetrics(orders, weekDays, todayKey),
    [orders, weekDays, todayKey],
  );

  const chronologicalScheduled = useMemo(
    () => buildChronologicalGroups(scheduledByDay),
    [scheduledByDay],
  );

  const nextUpcomingOrder = useMemo(
    () => findNextUpcomingOrder(chronologicalScheduled, todayKey),
    [chronologicalScheduled, todayKey],
  );

  const visibleWeekDays = useMemo(() => {
    if (!focusedDayKey) return weekDays;
    const match = weekDays.find((d) => dateToKey(d) === focusedDayKey);
    return match ? [match] : weekDays;
  }, [weekDays, focusedDayKey]);

  const { yearMonthCounts, yearTotalCount } = useMemo(
    () => computeYearMonthCounts(filteredOrders, anchorYear),
    [filteredOrders, anchorYear],
  );

  const rangeLabel = useMemo(
    () => formatScheduleRangeLabel(view, anchorYear, anchorDate, weekDays),
    [view, anchorYear, anchorDate, weekDays],
  );

  const shiftPeriod = useCallback(
    (direction: -1 | 1) =>
      setAnchorDate((prev) => shiftAnchorDate(prev, view, direction)),
    [view],
  );

  const goToday = useCallback(() => {
    setAnchorDate(new Date());
    setFocusedDayKey(null);
  }, []);

  const handleExportSchedule = useCallback(
    (format: ExportFormat = "xlsx") => exportSchedule(filteredOrders, format),
    [filteredOrders],
  );

  const handleExportCsv = useCallback(
    () => exportScheduleCsv(filteredOrders),
    [filteredOrders],
  );

  const toggleFocusedDay = useCallback((key: string) => {
    setFocusedDayKey((prev) => (prev === key ? null : key));
  }, []);

  const toggleShowUnscheduled = useCallback(() => {
    setShowUnscheduled((v) => !v);
  }, []);

  const selectDateInWeek = useCallback((date: Date, dayKey: string | null) => {
    setAnchorDate(date);
    setFocusedDayKey(dayKey);
    setView("week");
  }, []);

  const selectMonthInYear = useCallback(
    (month: number) => {
      setAnchorDate(new Date(anchorYear, month, 1));
      setFocusedDayKey(null);
      setView("month");
    },
    [anchorYear],
  );

  return {
    loading,
    error,
    refetch,
    notifications,
    removeNotification,
    view,
    setView,
    statusFilter,
    setStatusFilter,
    anchorYear,
    todayKey,
    weekDays,
    visibleWeekDays,
    monthCells,
    yearMonths,
    yearMonthCounts,
    yearTotalCount,
    rangeLabel,
    focusedDayKey,
    setFocusedDayKey,
    toggleFocusedDay,
    selectedOrder,
    setSelectedOrder,
    showUnscheduled,
    toggleShowUnscheduled,
    filteredOrders,
    scheduledByDay,
    unscheduledOrders,
    overlaps,
    metrics,
    chronologicalScheduled,
    nextUpcomingOrder,
    shiftPeriod,
    goToday,
    handleExportSchedule,
    handleExportCsv,
    selectDateInWeek,
    selectMonthInYear,
    ...actions,
  };
}
