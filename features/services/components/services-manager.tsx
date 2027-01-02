"use client";

import { Suspense, useRef } from "react";
import {
  FiCheckCircle,
  FiClock,
  FiLayers,
  FiPauseCircle,
  FiPlus,
  FiSearch,
} from "react-icons/fi";
import ServiceFormModal from "@/features/services/components/service-form-modal";
import { ServicesCatalogueGrid } from "@/features/services/components/services-catalogue-grid";
import { ServicesTableView } from "@/features/services/components/services-table-view";
import { useServicesManager } from "@/features/services/hooks/use-services-manager";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { ToastContainer } from "@/shared/ui/toast";

const SERVICE_FILTER_CHIPS = [
  { id: "ALL", label: "Todos" },
  { id: "ACTIVE", label: "Activos" },
  { id: "INACTIVE", label: "Inactivos" },
] as const;

function ServicesManagerInner() {
  const state = useServicesManager();
  const containerRef = useRef<HTMLDivElement>(null);

  useDashboardEntrance(containerRef, [state.loading, state.activeTab]);

  if (state.loading) return <DashboardPageSkeleton />;

  if (state.error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar los servicios"
        description={state.error}
        onRetry={() => void state.refetch()}
      />
    );
  }

  const activePct =
    state.counts.ALL > 0
      ? Math.round((state.counts.ACTIVE / state.counts.ALL) * 100)
      : 0;

  return (
    <div ref={containerRef} className="space-y-4">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Servicios"
            className="text-[28px] sm:text-[34px] font-semibold leading-[1.06] tracking-[-0.025em] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {state.counts.ACTIVE} activos · {state.counts.INACTIVE} inactivos ·{" "}
            {state.counts.TOTAL_REQUESTS} solicitudes (
            {state.counts.PENDING_REQUESTS} pendientes)
          </p>
        </div>

        <div className="fc-phead-actions">
          <ExportActionMenu
            disabled={state.filteredServices.length === 0}
            onExportXlsx={() => state.handleExportServices("xlsx")}
            onExportCsv={() => state.handleExportServices("csv")}
          />
          {state.canManage && (
            <button
              type="button"
              onClick={() => state.openModal()}
              className="t-btn-primary shrink-0"
            >
              <FiPlus className="size-4" />
              Nuevo servicio
            </button>
          )}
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
                <FiCheckCircle className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Activos
              </h2>
            </div>
            <span
              className={
                activePct > 0
                  ? "t-badge t-badge-accent tabular-nums"
                  : "t-badge tabular-nums"
              }
            >
              {activePct}%
            </span>
          </div>
          <div>
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
              {state.counts.ACTIVE}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              De {state.counts.ALL} servicios en catálogo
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
                <FiLayers className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Solicitudes
              </h2>
            </div>
            <i className="t-tick h-3.5!" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
              {state.counts.TOTAL_REQUESTS}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              Demanda acumulada registrada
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
                <FiClock className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Pendientes
              </h2>
            </div>
            <i className="t-tick t-tick-ink h-3.5!" aria-hidden="true" />
          </div>
          <div>
            <p
              className={`text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] tabular-nums ${
                state.counts.PENDING_REQUESTS > 0
                  ? "text-(--t-warn)"
                  : "text-(--t-text)"
              }`}
            >
              {state.counts.PENDING_REQUESTS}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              Requieren coordinación técnica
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
                <FiPauseCircle className="size-4" />
              </span>
              <h2 className="text-[14px] font-semibold leading-tight text-(--t-text) truncate">
                Inactivos
              </h2>
            </div>
            <i className="t-tick t-tick-muted h-3.5!" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
              {state.counts.INACTIVE}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) truncate">
              Ocultos en el catálogo público
            </p>
          </div>
        </div>
      </section>

      <div
        data-card
        className="t-card rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-3 xl:flex-row xl:items-center"
      >
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <DashboardTabs
            activeId={state.activeTab}
            onChange={state.setActiveTab}
            ariaLabel="Vistas de servicios"
            tabs={[
              { id: "catalogue", label: "Catálogo", badge: state.counts.ALL },
              { id: "table", label: "Tabla" },
            ]}
          />

          <div className="fc-chips-scroll flex flex-wrap items-center gap-1.5">
            {SERVICE_FILTER_CHIPS.map((chip) => {
              const active = state.filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => state.setFilter(chip.id)}
                  className={`t-chip ${active ? "t-chip-active" : ""}`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
                      active
                        ? "bg-white/15 text-current"
                        : "bg-(--t-card-3) text-(--t-muted)"
                    }`}
                  >
                    {state.counts[chip.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative w-full xl:max-w-xs shrink-0">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
          <input
            type="text"
            aria-label="Buscar servicios"
            placeholder="Buscar servicios…"
            value={state.searchTerm}
            onChange={(e) => state.setSearchTerm(e.target.value)}
            className="t-input t-input-search w-full"
          />
        </div>
      </div>

      {state.activeTab === "table" ? (
        <ServicesTableView
          services={state.filteredServices}
          searchTerm={state.searchTerm}
          canManage={state.canManage}
          onEdit={state.openModal}
          onDelete={state.setDeleteConfirm}
        />
      ) : (
        <ServicesCatalogueGrid
          services={state.filteredServices}
          searchTerm={state.searchTerm}
          canManage={state.canManage}
          togglingId={state.togglingId}
          demandByService={state.demandByService}
          onToggleActive={(service) => void state.handleToggleActive(service)}
          onEdit={state.openModal}
          onDelete={state.setDeleteConfirm}
        />
      )}

      {state.showFormModal && (
        <ServiceFormModal
          service={state.editingService}
          onClose={state.closeModal}
          onSuccess={(msg) => state.toast.showSuccess("Éxito", msg)}
          onError={(msg) => state.toast.showError("Error", msg)}
          onSubmit={state.handleSubmit}
        />
      )}

      {state.deleteConfirm && (
        <ConfirmModal
          isOpen={true}
          title="Confirmar eliminación"
          message="¿Estás seguro de que deseas eliminar este servicio? Esta acción no se puede deshacer."
          onConfirm={() => {
            if (state.deleteConfirm) {
              void state.handleDelete(state.deleteConfirm);
            }
          }}
          onClose={() => state.setDeleteConfirm(null)}
          type="danger"
        />
      )}

      <ToastContainer
        notifications={state.toast.notifications}
        onClose={state.toast.removeNotification}
      />
    </div>
  );
}

export default function ServicesManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ServicesManagerInner />
    </Suspense>
  );
}
