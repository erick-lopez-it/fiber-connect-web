"use client";

import {
  FiEdit2,
  FiGlobe,
  FiPauseCircle,
  FiPlayCircle,
  FiTrash2,
} from "react-icons/fi";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import type { WebhookEndpoint } from "../webhooks.types";

interface WebhookEndpointsListProps {
  endpoints: WebhookEndpoint[];
  error: string | null;
  mutatingId: string | null;
  onRetryLoad: () => void;
  onViewDeliveries: (endpointId: string) => void;
  onToggleDisabled: (ep: WebhookEndpoint) => void;
  onEdit: (ep: WebhookEndpoint) => void;
  onDelete: (ep: WebhookEndpoint) => void;
}

export function WebhookEndpointsList({
  endpoints,
  error,
  mutatingId,
  onRetryLoad,
  onViewDeliveries,
  onToggleDisabled,
  onEdit,
  onDelete,
}: WebhookEndpointsListProps) {
  if (error && endpoints.length === 0) {
    return (
      <DashboardErrorState
        title="No pudimos cargar los webhooks"
        description={error}
        onRetry={onRetryLoad}
      />
    );
  }

  if (endpoints.length === 0) {
    return (
      <div
        data-card
        className="t-card rounded-[22px] p-12 text-center space-y-2"
      >
        <FiGlobe className="mx-auto text-(--t-faint) size-10" />
        <p className="text-[14px] text-(--t-muted)">
          Todavía no configuraste endpoints de webhook
        </p>
      </div>
    );
  }

  return (
    <section data-card className="t-card rounded-[22px] p-4 md:p-5 min-w-0">
      <div className="t-chead mb-2">
        <span className="t-disc" aria-hidden="true">
          <FiGlobe className="size-4" />
        </span>
        <h2 className="text-[15px] font-semibold text-(--t-text) flex-1 min-w-0 truncate">
          Endpoints configurados
        </h2>
        <span className="t-badge">{endpoints.length}</span>
      </div>

      <div>
        {endpoints.map((ep) => {
          const busy = mutatingId === ep.id;
          return (
            <div
              key={ep.id}
              className="t-drow flex-col items-stretch gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`t-pill t-pill-dot shrink-0 ${ep.disabled ? "t-pill-neutral" : "t-pill-good"}`}
                  >
                    {ep.disabled ? "Pausado" : "Activo"}
                  </span>
                  <p
                    className="text-[13.5px] font-mono font-semibold text-(--t-text) truncate min-w-0 flex-1"
                    title={ep.url}
                  >
                    {ep.url}
                  </p>
                </div>
                {ep.description && (
                  <p className="text-[12.5px] text-(--t-muted)">
                    {ep.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {ep.eventTypes.map((ev) => (
                    <span
                      key={ev}
                      className="px-2 py-0.5 rounded-full bg-(--t-card-2) text-[11px] font-mono text-(--t-muted)"
                    >
                      {ev}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onViewDeliveries(ep.id)}
                  className="t-btn-sm"
                >
                  Entregas
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onToggleDisabled(ep)}
                  className="t-btn-sm disabled:opacity-50"
                  title={ep.disabled ? "Reactivar" : "Pausar"}
                >
                  {ep.disabled ? (
                    <FiPlayCircle className="size-3.5" />
                  ) : (
                    <FiPauseCircle className="size-3.5" />
                  )}
                  {ep.disabled ? "Activar" : "Pausar"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEdit(ep)}
                  className="t-ibtn"
                  aria-label="Editar endpoint"
                >
                  <FiEdit2 className="size-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDelete(ep)}
                  className="t-ibtn text-(--t-bad)"
                  aria-label="Eliminar endpoint"
                >
                  <FiTrash2 className="size-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
