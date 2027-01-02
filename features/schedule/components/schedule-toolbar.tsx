"use client";

import {
  FiCalendar,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiInbox,
} from "react-icons/fi";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import {
  type ScheduleMetrics,
  type ScheduleView,
  STATUS_FILTER_OPTIONS,
  type StatusFilter,
  VIEW_OPTIONS,
} from "../schedule.types";

interface ScheduleToolbarProps {
  metrics: ScheduleMetrics;
  hasFilteredOrders: boolean;
  view: ScheduleView;
  statusFilter: StatusFilter;
  rangeLabel: string;
  yearTotalCount: number;
  onExportXlsx: () => void;
  onExportCsv: () => void;
  onShiftPeriod: (direction: -1 | 1) => void;
  onGoToday: () => void;
  onStatusFilterChange: (status: StatusFilter) => void;
  onViewChange: (view: ScheduleView) => void;
}

export function ScheduleToolbar({
  metrics,
  hasFilteredOrders,
  view,
  statusFilter,
  rangeLabel,
  yearTotalCount,
  onExportXlsx,
  onExportCsv,
  onShiftPeriod,
  onGoToday,
  onStatusFilterChange,
  onViewChange,
}: ScheduleToolbarProps) {
  return (
    <>
      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Agenda"
            className="text-[28px] sm:text-[34px] font-semibold leading-[1.06] tracking-[-0.025em] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {metrics.todayCount} hoy · {metrics.weekCount} esta semana ·{" "}
            {metrics.unscheduledCount} sin fecha · {metrics.completedCount}{" "}
            completadas
          </p>
        </div>

        <div className="fc-phead-actions">
          <ExportActionMenu
            disabled={!hasFilteredOrders}
            onExportXlsx={onExportXlsx}
            onExportCsv={onExportCsv}
          />
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <div
          data-card
          className="t-card-deep rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiClock className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Visitas hoy
              </h2>
            </div>
            <i className="t-tick h-3.5!" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
              {metrics.todayCount}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              Programadas para la jornada
            </p>
          </div>
        </div>

        <div
          data-card
          className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiCalendar className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Esta semana
              </h2>
            </div>
            <i className="t-tick t-tick-ink h-3.5!" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
              {metrics.weekCount}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              Instalaciones en agenda
            </p>
          </div>
        </div>

        <div
          data-card
          className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiInbox className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Sin fecha
              </h2>
            </div>
            <i className="t-tick t-tick-muted h-3.5!" aria-hidden="true" />
          </div>
          <div>
            <p
              className={`text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] tabular-nums ${
                metrics.unscheduledCount > 0
                  ? "text-(--t-warn)"
                  : "text-(--t-text)"
              }`}
            >
              {metrics.unscheduledCount}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              Pendientes de coordinar
            </p>
          </div>
        </div>

        <div
          data-card
          className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiCheckCircle className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Completadas
              </h2>
            </div>
            <i className="t-tick t-tick-muted h-3.5!" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
              {metrics.completedCount}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              Visitas técnicas finalizadas
            </p>
          </div>
        </div>
      </section>

      <div
        data-card
        className="t-card rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-3 xl:flex-row xl:items-center"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onShiftPeriod(-1)}
              className="t-ibtn"
              aria-label="Período anterior"
            >
              <FiChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={onGoToday}
              className="t-btn h-9.5 px-3.5"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => onShiftPeriod(1)}
              className="t-ibtn"
              aria-label="Período siguiente"
            >
              <FiChevronRight className="size-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 ml-1 min-w-0">
            <h2 className="text-[15.5px] font-semibold text-(--t-text) truncate">
              {rangeLabel}
            </h2>
            {view === "year" && yearTotalCount > 0 && (
              <span className="t-badge tabular-nums shrink-0">
                {yearTotalCount} {yearTotalCount === 1 ? "visita" : "visitas"}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="fc-chips-scroll flex flex-wrap items-center gap-1.5">
            {STATUS_FILTER_OPTIONS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => onStatusFilterChange(chip.id)}
                className={`t-chip ${statusFilter === chip.id ? "t-chip-active" : ""}`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <DashboardSegmented
            value={view}
            onChange={onViewChange}
            ariaLabel="Vista de agenda"
            options={[...VIEW_OPTIONS]}
          />
        </div>
      </div>
    </>
  );
}
