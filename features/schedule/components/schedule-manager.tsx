"use client";

import { Suspense, useRef } from "react";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import {
  DashboardPageSkeleton,
  ScheduleSkeleton,
} from "@/shared/ui/dashboard-skeletons";
import { ToastContainer } from "@/shared/ui/toast";
import { useScheduleState } from "../hooks/use-schedule-state";
import { ScheduleDetailDrawer } from "./schedule-detail-drawer";
import { ScheduleListView } from "./schedule-list-view";
import { ScheduleMonthView } from "./schedule-month-view";
import { ScheduleToolbar } from "./schedule-toolbar";
import { ScheduleUnscheduledPanel } from "./schedule-unscheduled-panel";
import { ScheduleWeekView } from "./schedule-week-view";
import { ScheduleYearView } from "./schedule-year-view";

function ScheduleManagerInner() {
  const state = useScheduleState();
  const containerRef = useRef<HTMLDivElement>(null);

  useDashboardEntrance(containerRef, [state.loading, state.view]);

  if (state.loading) {
    return <ScheduleSkeleton />;
  }

  if (state.error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar la agenda"
        description={state.error}
        onRetry={() => void state.refetch()}
      />
    );
  }

  return (
    <div ref={containerRef} className="space-y-4">
      <ScheduleToolbar
        metrics={state.metrics}
        hasFilteredOrders={state.filteredOrders.length > 0}
        view={state.view}
        statusFilter={state.statusFilter}
        rangeLabel={state.rangeLabel}
        yearTotalCount={state.yearTotalCount}
        onExportXlsx={() => state.handleExportSchedule("xlsx")}
        onExportCsv={() => state.handleExportSchedule("csv")}
        onShiftPeriod={state.shiftPeriod}
        onGoToday={state.goToday}
        onStatusFilterChange={state.setStatusFilter}
        onViewChange={state.setView}
      />

      {state.view === "week" && (
        <ScheduleWeekView
          weekDays={state.weekDays}
          visibleWeekDays={state.visibleWeekDays}
          todayKey={state.todayKey}
          focusedDayKey={state.focusedDayKey}
          scheduledByDay={state.scheduledByDay}
          overlaps={state.overlaps}
          nextUpcomingOrder={state.nextUpcomingOrder}
          unscheduledOrders={state.unscheduledOrders}
          showUnscheduled={state.showUnscheduled}
          onToggleFocusedDay={state.toggleFocusedDay}
          onClearFocusedDay={() => state.setFocusedDayKey(null)}
          onSelectOrder={state.setSelectedOrder}
          onToggleShowUnscheduled={state.toggleShowUnscheduled}
          getOrderWhatsAppUrl={state.getOrderWhatsAppUrl}
        />
      )}

      {state.view === "month" && (
        <ScheduleMonthView
          monthCells={state.monthCells}
          todayKey={state.todayKey}
          scheduledByDay={state.scheduledByDay}
          onSelectOrder={state.setSelectedOrder}
          onOpenDayInWeek={(date) => state.selectDateInWeek(date, null)}
        />
      )}

      {state.view === "year" && (
        <ScheduleYearView
          anchorYear={state.anchorYear}
          yearMonths={state.yearMonths}
          yearMonthCounts={state.yearMonthCounts}
          todayKey={state.todayKey}
          scheduledByDay={state.scheduledByDay}
          onSelectMonth={state.selectMonthInYear}
          onSelectDay={(date, dayKey) => state.selectDateInWeek(date, dayKey)}
        />
      )}

      {state.view === "list" && (
        <ScheduleListView
          groups={state.chronologicalScheduled}
          todayKey={state.todayKey}
          overlaps={state.overlaps}
          getOrderWhatsAppUrl={state.getOrderWhatsAppUrl}
          onSelectOrder={state.setSelectedOrder}
        />
      )}

      {state.view !== "week" && (
        <ScheduleUnscheduledPanel
          orders={state.unscheduledOrders}
          showUnscheduled={state.showUnscheduled}
          onToggleShow={state.toggleShowUnscheduled}
          onSelectOrder={state.setSelectedOrder}
        />
      )}

      <ScheduleDetailDrawer
        selectedOrder={state.selectedOrder}
        updatingId={state.updatingId}
        isRescheduling={state.isRescheduling}
        onClose={() => state.setSelectedOrder(null)}
        onReschedule={state.handleReschedule}
        onPaymentToggle={state.handlePaymentToggle}
        onStatusChange={state.handleStatusChange}
        getOrderWhatsAppUrl={state.getOrderWhatsAppUrl}
      />

      <ConfirmModal
        isOpen={Boolean(state.cancelVisitOrder)}
        onClose={() => state.setCancelVisitOrder(null)}
        onConfirm={state.confirmCancelVisit}
        title="Cancelar visita técnica"
        message={
          state.cancelVisitOrder
            ? `¿Estás seguro de que querés cancelar la visita #${state.cancelVisitOrder.orderNumber}?`
            : ""
        }
        confirmText="Cancelar visita"
        type="danger"
      />

      <ToastContainer
        notifications={state.notifications}
        onClose={state.removeNotification}
      />
    </div>
  );
}

export default function ScheduleManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ScheduleManagerInner />
    </Suspense>
  );
}
