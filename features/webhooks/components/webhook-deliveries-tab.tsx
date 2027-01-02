"use client";

import {
  FiChevronLeft,
  FiChevronRight,
  FiInbox,
  FiRefreshCw,
} from "react-icons/fi";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardSectionSkeleton } from "@/shared/ui/dashboard-skeletons";
import {
  WEBHOOK_DELIVERY_STATUS_LABELS,
  WEBHOOK_DELIVERY_STATUS_OPTIONS,
  WEBHOOK_DELIVERY_STATUS_PILL,
  WEBHOOK_EVENT_LABELS,
  WEBHOOK_EVENT_TYPES,
  type WebhookDeliveriesFilter,
  type WebhookDelivery,
  type WebhookDeliveryStatus,
  type WebhookEndpoint,
  type WebhookEventType,
} from "../webhooks.types";

interface WebhookDeliveriesTabProps {
  endpoints: WebhookEndpoint[];
  deliveries: WebhookDelivery[];
  total: number;
  loading: boolean;
  error: string | null;
  filters: WebhookDeliveriesFilter;
  retryingId: string | null;
  onFiltersChange: (next: WebhookDeliveriesFilter) => void;
  onRefresh: () => void;
  onRetry: (deliveryId: string) => void;
}

function formatDeliveryDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function WebhookDeliveriesTab({
  endpoints,
  deliveries,
  total,
  loading,
  error,
  filters,
  retryingId,
  onFiltersChange,
  onRefresh,
  onRetry,
}: WebhookDeliveriesTabProps) {
  const endpointById = new Map(endpoints.map((ep) => [ep.id, ep.url]));
  const currentPage =
    Math.floor(filters.offset / Math.max(1, filters.limit)) + 1;
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, filters.limit)));

  const handlePage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    onFiltersChange({ ...filters, offset: (clamped - 1) * filters.limit });
  };

  return (
    <div className="space-y-3 min-w-0">
      <div className="t-card rounded-[22px] p-3.5 md:p-4 flex flex-wrap items-center gap-2.5 min-w-0">
        <select
          aria-label="Filtrar por endpoint"
          value={filters.endpointId ?? ""}
          onChange={(e) =>
            onFiltersChange({
              ...filters,
              endpointId: e.target.value,
              offset: 0,
            })
          }
          className="t-select custom-select h-9 text-[13px] min-w-0 w-full sm:w-auto sm:min-w-48 flex-1 sm:flex-initial"
        >
          <option value="">Todos los endpoints</option>
          {endpoints.map((ep) => (
            <option key={ep.id} value={ep.id}>
              {ep.description ? `${ep.description} — ` : ""}
              {ep.url}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por estado"
          value={filters.status ?? ""}
          onChange={(e) =>
            onFiltersChange({
              ...filters,
              status: e.target.value as "" | WebhookDeliveryStatus,
              offset: 0,
            })
          }
          className="t-select custom-select h-9 text-[13px] min-w-0 w-full sm:w-auto"
        >
          {WEBHOOK_DELIVERY_STATUS_OPTIONS.map((opt) => (
            <option key={opt.id || "all"} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por tipo de evento"
          value={filters.type ?? ""}
          onChange={(e) =>
            onFiltersChange({ ...filters, type: e.target.value, offset: 0 })
          }
          className="t-select custom-select h-9 text-[13px] min-w-0 w-full sm:w-auto"
        >
          <option value="">Todos los eventos</option>
          {WEBHOOK_EVENT_TYPES.map((ev) => (
            <option key={ev} value={ev}>
              {WEBHOOK_EVENT_LABELS[ev]} ({ev})
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="t-btn-sm ml-auto"
        >
          <FiRefreshCw
            className={`size-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Actualizar
        </button>
      </div>

      {loading ? (
        <DashboardSectionSkeleton />
      ) : error ? (
        <DashboardErrorState
          title="No pudimos cargar las entregas"
          description={error}
          onRetry={onRefresh}
        />
      ) : deliveries.length === 0 ? (
        <div className="t-card rounded-[22px] p-12 text-center space-y-2">
          <FiInbox className="mx-auto text-(--t-faint) size-10" />
          <p className="text-[14px] text-(--t-muted)">
            No hay entregas registradas con los filtros actuales
          </p>
        </div>
      ) : (
        <>
          <section className="t-card rounded-[22px] overflow-hidden min-w-0">
            <div className="t-chead px-5 pt-4 pb-3 border-b border-(--t-line)">
              <span className="t-disc" aria-hidden="true">
                <FiInbox className="size-4" />
              </span>
              <h2 className="text-[15px] font-semibold text-(--t-text) flex-1 min-w-0 truncate">
                Historial de entregas
              </h2>
              <span className="t-badge tabular-nums">{total}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="t-table">
                <thead>
                  <tr>
                    <th>Evento</th>
                    <th>Endpoint</th>
                    <th>Estado</th>
                    <th className="fc-hide-md">HTTP / Intentos</th>
                    <th className="fc-hide-md">Fecha</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((d) => {
                    const httpCode = d.statusCode ?? d.responseStatus ?? null;
                    const attempts = d.attempts ?? d.attemptCount ?? 0;
                    const errText = d.lastError ?? d.error ?? null;
                    const url =
                      d.endpointUrl ||
                      endpointById.get(d.endpointId) ||
                      d.endpointId;
                    const eventLabel =
                      WEBHOOK_EVENT_LABELS[d.type as WebhookEventType] ??
                      d.type;
                    const pillClass =
                      WEBHOOK_DELIVERY_STATUS_PILL[d.status] ??
                      "t-pill-neutral";
                    const statusLabel =
                      WEBHOOK_DELIVERY_STATUS_LABELS[d.status] ?? d.status;

                    return (
                      <tr key={d.id}>
                        <td>
                          <p className="font-semibold text-(--t-text) text-[13px]">
                            {eventLabel}
                          </p>
                          <p className="text-[11px] font-mono text-(--t-muted)">
                            {d.type}
                          </p>
                        </td>
                        <td>
                          <p
                            className="text-[12.5px] font-mono text-(--t-text) truncate max-w-60"
                            title={url}
                          >
                            {url}
                          </p>
                          {errText && (
                            <p
                              className="text-[11.5px] text-(--t-bad) truncate max-w-64"
                              title={errText}
                            >
                              {errText}
                            </p>
                          )}
                        </td>
                        <td>
                          <span className={`t-pill t-pill-dot ${pillClass}`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="fc-hide-md text-[12.5px] text-(--t-muted)">
                          {httpCode ? `HTTP ${httpCode}` : "—"} · {attempts}{" "}
                          {attempts === 1 ? "intento" : "intentos"}
                        </td>
                        <td className="fc-hide-md text-[12.5px] text-(--t-muted) whitespace-nowrap">
                          {formatDeliveryDate(d.deliveredAt ?? d.createdAt)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            disabled={retryingId === d.id}
                            onClick={() => onRetry(d.id)}
                            className="t-btn-sm disabled:opacity-50"
                          >
                            <FiRefreshCw
                              className={`size-3.5 ${retryingId === d.id ? "animate-spin" : ""}`}
                            />
                            {retryingId === d.id
                              ? "Reintentando…"
                              : "Reintentar"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-(--t-muted)">
              <span>
                Página {currentPage} de {totalPages} ({total} entregas)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => handlePage(currentPage - 1)}
                  className="t-btn-sm disabled:opacity-40"
                >
                  <FiChevronLeft className="size-3.5" />
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => handlePage(currentPage + 1)}
                  className="t-btn-sm disabled:opacity-40"
                >
                  Siguiente
                  <FiChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
