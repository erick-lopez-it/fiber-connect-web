"use client";

import { FiLogOut, FiMonitor, FiTrash2 } from "react-icons/fi";
import type { AuthSession } from "@/features/auth/auth.types";

interface ActiveSessionsSectionProps {
  sessions: AuthSession[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onRevokeSession: (sessionId: string) => void;
  onLogoutAll: () => void;
}

export function ActiveSessionsSection({
  sessions,
  loading,
  error,
  onRetry,
  onRevokeSession,
  onLogoutAll,
}: ActiveSessionsSectionProps) {
  return (
    <section
      data-card
      className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-4"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiMonitor className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Sesiones activas
              </h2>
              {!loading && !error && (
                <span className="t-badge tabular-nums shrink-0">
                  {sessions.length}
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-(--t-muted)">
              Dispositivos con sesión iniciada en tu cuenta
            </p>
          </div>
        </div>
        {sessions.length > 1 && (
          <button
            type="button"
            onClick={onLogoutAll}
            className="t-btn-sm shrink-0"
          >
            <FiLogOut className="size-3.5" />
            Cerrar todas
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-[12.5px] text-(--t-muted)">Cargando sesiones…</p>
      ) : error ? (
        <div
          role="alert"
          className="rounded-[14px] border border-current/20 bg-(--t-bad-soft) px-4 py-3 text-[12.5px] text-(--t-bad) flex flex-wrap items-center justify-between gap-2"
        >
          <span className="min-w-0">{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="t-btn-ghost h-8 px-3 text-[12px]"
          >
            Reintentar
          </button>
        </div>
      ) : sessions.length === 0 ? (
        <p className="text-[12.5px] text-(--t-muted)">
          No hay sesiones activas registradas.
        </p>
      ) : (
        <div>
          {sessions.map((session) => (
            <div
              key={session.id}
              className="t-drow justify-between text-[12.5px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="t-tick" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-(--t-text) truncate max-w-full">
                      {session.userAgent || "Navegador / Cliente"}
                    </p>
                    <span className="t-pill t-pill-good t-pill-dot h-5 px-2 text-[10.5px] shrink-0">
                      Activa
                    </span>
                  </div>
                  <p className="text-[11.5px] text-(--t-muted) truncate">
                    IP: {session.ipAddress || "Desconocida"} · Creada:{" "}
                    {new Date(session.createdAt).toLocaleDateString("es-AR")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRevokeSession(session.id)}
                className="t-btn-ghost h-8 px-2.5 text-[12px] text-(--t-bad) shrink-0"
                aria-label="Revocar sesión"
              >
                <FiTrash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
