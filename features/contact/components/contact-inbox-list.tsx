"use client";

import { FiCheck, FiInbox, FiMail, FiMessageCircle } from "react-icons/fi";
import { getInitials } from "@/shared/utils/formatters";
import {
  buildContactMailtoHref,
  CONTACT_STATUS_LABELS,
  CONTACT_STATUS_PILL,
  type ContactMessage,
  type ContactMessageStatus,
  formatContactDate,
} from "../contact.types";

interface ContactInboxListProps {
  messages: ContactMessage[];
  selectedId: string | null;
  updatingId: string | null;
  getWhatsAppHref: (msg: ContactMessage) => string;
  onSelect: (id: string) => void;
  onStatusChange: (id: string, status: ContactMessageStatus) => void;
}

export function ContactInboxList({
  messages,
  selectedId,
  updatingId,
  getWhatsAppHref,
  onSelect,
  onStatusChange,
}: ContactInboxListProps) {
  if (messages.length === 0) {
    return (
      <div className="py-12 text-center space-y-2">
        <FiInbox className="mx-auto text-(--t-faint) size-9" />
        <p className="text-[13.5px] text-(--t-muted)">
          No hay mensajes con los filtros actuales
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0 -mx-1 px-1">
      {messages.map((m) => {
        const isSelected = selectedId === m.id;
        const isNew = m.status === "NEW";
        return (
          <div
            key={m.id}
            className={`t-drow items-start! rounded-[16px] px-2.5 transition-colors ${
              isSelected ? "bg-(--t-card-2)" : "hover:bg-(--t-hover)"
            }`}
          >
            <span
              className={`t-tick mt-1.5 ${
                isSelected || isNew ? "" : "t-tick-muted"
              }`}
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => onSelect(m.id)}
              className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span
                className="hidden sm:inline-grid t-disc text-[11.5px] font-bold mt-0.5"
                aria-hidden="true"
              >
                {getInitials(m.name, m.email)}
              </span>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                  <span className="text-[13.5px] font-semibold text-(--t-text) truncate">
                    {m.name}
                  </span>
                  <span
                    className={`t-pill t-pill-dot shrink-0 ${CONTACT_STATUS_PILL[m.status]}`}
                  >
                    {CONTACT_STATUS_LABELS[m.status]}
                  </span>
                  <span className="text-[11.5px] text-(--t-faint) whitespace-nowrap tabular-nums sm:ml-auto">
                    {formatContactDate(m.createdAt)}
                  </span>
                </div>

                <p className="text-[13px] font-semibold text-(--t-text) truncate">
                  {m.subject}
                </p>

                <p className="text-[12.5px] text-(--t-muted) line-clamp-2">
                  {m.message}
                </p>

                <p className="text-[11.5px] text-(--t-faint) truncate">
                  {m.email}
                  {m.phone ? ` · ${m.phone}` : ""}
                </p>
              </div>
            </button>

            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0 pt-0.5">
              {isNew && (
                <button
                  type="button"
                  disabled={updatingId === m.id}
                  onClick={() => onStatusChange(m.id, "READ")}
                  className="t-btn-sm disabled:opacity-50"
                  title="Marcar como leído"
                >
                  <FiCheck className="size-3.5" />
                  <span className="hidden sm:inline">Leído</span>
                </button>
              )}
              <div className="flex items-center gap-1">
                <a
                  href={buildContactMailtoHref(m)}
                  className="t-ibtn size-8.5"
                  title="Responder por email"
                  aria-label="Responder por email"
                >
                  <FiMail className="size-3.5" />
                </a>
                <a
                  href={getWhatsAppHref(m)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="t-ibtn size-8.5"
                  title="Abrir en WhatsApp"
                  aria-label="Abrir en WhatsApp"
                >
                  <FiMessageCircle className="size-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => onSelect(m.id)}
                  className="t-btn-sm xl:hidden"
                >
                  Leer
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
