"use client";

import { FiActivity, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { ACTION_LABELS, ENTITY_LABELS } from "@/features/audit/audit.constants";
import type { AuditLog } from "@/features/audit/audit.types";
import { formatAuditDate, parseChanges } from "@/features/audit/audit.utils";

const ACTION_PILL_CLASSES: Record<string, string> = {
  CREATE: "t-pill-primary",
  UPDATE: "t-pill-neutral",
  DELETE: "t-pill-bad",
  READ: "t-pill-neutral",
  SECURITY: "t-pill-warn",
};

export interface AuditLogListProps {
  logs: AuditLog[];
  total: number;
  offset: number;
  currentPage: number;
  totalPages: number;
  loading: boolean;
  onPageChange: (nextPage: number) => void;
}

export function AuditLogList({
  logs,
  total,
  offset,
  currentPage,
  totalPages,
  loading,
  onPageChange,
}: AuditLogListProps) {
  if (logs.length === 0) {
    return (
      <div className="t-card rounded-[22px] p-12 text-center">
        <FiActivity className="mx-auto text-(--t-muted) mb-3 size-10" />
        <p className="text-[14px] text-(--t-muted)">
          No hay registros de auditoría
        </p>
      </div>
    );
  }

  return (
    <section className="t-card rounded-[22px] p-4 md:p-5 min-w-0">
      <div className="t-chead flex-wrap gap-y-2">
        <span className="t-disc" aria-hidden="true">
          <FiActivity className="size-4" />
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="text-[15px] font-semibold text-(--t-text)">
            Registro de actividad
          </h2>
          <p className="text-[12.5px] text-(--t-muted)">
            Mostrando {offset + 1}–{Math.min(offset + logs.length, total)} de{" "}
            {total} registros
          </p>
        </div>
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1 || loading}
              onClick={() => onPageChange(currentPage - 1)}
              className="t-btn-sm disabled:opacity-45"
              aria-label="Página anterior"
            >
              <FiChevronLeft className="size-3.5" />
              Anterior
            </button>
            <span className="text-[12.5px] font-medium text-(--t-text)">
              Página {currentPage} de {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages || loading}
              onClick={() => onPageChange(currentPage + 1)}
              className="t-btn-sm disabled:opacity-45"
              aria-label="Página siguiente"
            >
              Siguiente
              <FiChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="mt-2">
        {logs.map((log) => {
          const actionInfo = ACTION_LABELS[log.action] || {
            label: log.action,
            color: "",
          };
          const pillClass = ACTION_PILL_CLASSES[log.action] || "t-pill-neutral";
          const changes = parseChanges(log.changes);

          return (
            <div
              key={log.id}
              data-row
              className="t-drow items-start py-4 flex-col gap-3 sm:flex-row sm:justify-between"
            >
              <div className="flex-1 min-w-0 max-w-full space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className={`t-pill t-pill-dot ${pillClass}`}>
                    {actionInfo.label}
                  </span>
                  <span className="text-[14px] font-semibold text-(--t-text)">
                    {ENTITY_LABELS[log.entity] || log.entity}
                  </span>
                  {log.entityId && (
                    <span className="text-[12px] text-(--t-muted)">
                      ID: {log.entityId.slice(0, 8)}…
                    </span>
                  )}
                </div>

                <p className="text-[13px] text-(--t-muted)">
                  Por{" "}
                  <span className="font-semibold text-(--t-text)">
                    {log.userName ||
                      log.userId ||
                      (log.actorType === "PUBLIC" ? "Visitante" : "Sistema")}
                  </span>
                </p>

                {log.eventType && (
                  <p className="text-[12px] text-(--t-muted)">
                    Evento: {log.eventType} · {log.outcome}
                  </p>
                )}
                {log.requestId && (
                  <p className="text-[12px] text-(--t-muted) break-all">
                    Solicitud: {log.requestId}
                  </p>
                )}
                {log.source && (
                  <p className="text-[12px] text-(--t-muted)">
                    Origen: {log.source}
                  </p>
                )}

                {changes && (
                  <details className="pt-1">
                    <summary className="t-link text-[12.5px]">
                      Ver cambios
                    </summary>
                    <pre className="mt-2 p-3 rounded-[14px] bg-(--t-card-2) text-[12px] text-(--t-text) overflow-x-auto max-w-full">
                      {JSON.stringify(changes, null, 2)}
                    </pre>
                  </details>
                )}
              </div>

              <div className="text-[12px] font-medium text-(--t-muted) whitespace-nowrap shrink-0">
                {formatAuditDate(log.createdAt)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
