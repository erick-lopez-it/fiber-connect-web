"use client";

import { useState } from "react";
import { FiClock, FiMessageCircle } from "react-icons/fi";
import ConfirmModal from "@/shared/ui/confirm-modal";
import type { WhatsAppSendLogEntry } from "../whatsapp.utils";

interface WhatsAppHistoryTabProps {
  sendLog: WhatsAppSendLogEntry[];
  onClearHistory: () => void;
}

export function WhatsAppHistoryTab({
  sendLog,
  onClearHistory,
}: WhatsAppHistoryTabProps) {
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  return (
    <>
      <section
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 min-w-0 space-y-4 overflow-hidden"
      >
        <div className="t-chead flex-wrap">
          <span className="t-disc" aria-hidden="true">
            <FiClock className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
              Historial de envíos
            </h2>
            <p className="text-[12px] text-(--t-muted) truncate">
              Últimos {sendLog.length} envíos registrados en este navegador
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="t-badge tabular-nums">{sendLog.length}</span>
            {sendLog.length > 0 && (
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                className="t-btn-sm"
              >
                Limpiar historial
              </button>
            )}
          </div>
        </div>

        {sendLog.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <FiMessageCircle className="mx-auto text-(--t-faint) size-9" />
            <p className="text-[13.5px] text-(--t-muted)">
              Todavía no hay envíos registrados
            </p>
          </div>
        ) : (
          <>
            <div className="md:hidden min-w-0">
              {sendLog.map((entry) => (
                <div
                  key={entry.id}
                  className="t-drow flex-col! items-stretch! gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                      {entry.customerName}
                    </p>
                    <span className="text-[11.5px] text-(--t-muted) whitespace-nowrap tabular-nums shrink-0">
                      {new Date(entry.sentAt).toLocaleString("es-AR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-(--t-muted)">
                    <span className="t-pill t-pill-neutral">
                      {entry.templateName}
                    </span>
                    {entry.phone && (
                      <span className="truncate">{entry.phone}</span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-(--t-muted) line-clamp-2">
                    {entry.preview}
                  </p>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto -mx-4 md:-mx-5">
              <table className="t-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Plantilla</th>
                    <th>Mensaje</th>
                  </tr>
                </thead>
                <tbody>
                  {sendLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="text-(--t-muted) whitespace-nowrap tabular-nums">
                        {new Date(entry.sentAt).toLocaleString("es-AR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td>
                        <p className="font-semibold text-(--t-text)">
                          {entry.customerName}
                        </p>
                        <p className="text-[11.5px] text-(--t-muted)">
                          {entry.phone}
                        </p>
                      </td>
                      <td>
                        <span className="t-pill t-pill-neutral">
                          {entry.templateName}
                        </span>
                      </td>
                      <td className="max-w-md truncate text-(--t-muted)">
                        {entry.preview}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {clearConfirmOpen && (
        <ConfirmModal
          isOpen={true}
          title="Limpiar historial de envíos"
          message="¿Estás seguro de que querés borrar todo el historial local de mensajes enviados por WhatsApp?"
          confirmText="Limpiar"
          onConfirm={() => {
            setClearConfirmOpen(false);
            onClearHistory();
          }}
          onClose={() => setClearConfirmOpen(false)}
          type="danger"
        />
      )}
    </>
  );
}
