"use client";

import {
  FiCheck,
  FiClock,
  FiMail,
  FiMessageCircle,
  FiPhone,
  FiX,
} from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import { getInitials } from "@/shared/utils/formatters";
import { buildWhatsAppUrl } from "@/shared/utils/whatsapp-templates";
import {
  buildContactMailtoHref,
  CONTACT_STATUS_LABELS,
  CONTACT_STATUS_ORDER,
  CONTACT_STATUS_PILL,
  type ContactMessage,
  type ContactMessageStatus,
  formatContactDate,
} from "../contact.types";

interface ContactMessageDetailBodyProps {
  message: ContactMessage;
  updating: boolean;
  onStatusChange: (id: string, status: ContactMessageStatus) => void;
}

function ContactMessageDetailBody({
  message,
  updating,
  onStatusChange,
}: ContactMessageDetailBodyProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-(--t-card-2) p-3.5 space-y-2 text-[13px]">
        <p className="flex items-center gap-2 text-(--t-text) min-w-0">
          <FiMail className="text-(--t-muted) size-4 shrink-0" />
          <a href={buildContactMailtoHref(message)} className="t-link truncate">
            {message.email}
          </a>
        </p>
        {message.phone && (
          <p className="flex items-center gap-2 text-(--t-text) min-w-0">
            <FiPhone className="text-(--t-muted) size-4 shrink-0" />
            <span className="truncate">{message.phone}</span>
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-(--t-card-2) p-4 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-(--t-faint)">
          Asunto
        </p>
        <p className="text-[14.5px] font-semibold text-(--t-text) wrap-break-word">
          {message.subject}
        </p>
        <div className="pt-2.5 border-t border-(--t-line)">
          <p className="text-[13.5px] text-(--t-text) leading-relaxed whitespace-pre-wrap wrap-break-word">
            {message.message}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-(--t-faint)">
          Cambiar estado
        </p>
        <div className="grid grid-cols-2 gap-2">
          {CONTACT_STATUS_ORDER.map((st) => (
            <button
              key={st}
              type="button"
              disabled={updating || message.status === st}
              onClick={() => onStatusChange(message.id, st)}
              className={`t-btn-sm justify-start disabled:opacity-50 ${
                message.status === st ? "t-chip-active" : ""
              }`}
            >
              <FiCheck className="size-3.5 shrink-0" />
              <span className="truncate">{CONTACT_STATUS_LABELS[st]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface ContactMessageDetailCardProps {
  message: ContactMessage | null;
  companyBrandName: string;
  updating: boolean;
  onStatusChange: (id: string, status: ContactMessageStatus) => void;
}

export function ContactMessageDetailCard({
  message,
  companyBrandName,
  updating,
  onStatusChange,
}: ContactMessageDetailCardProps) {
  if (!message) {
    return (
      <aside
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 min-w-0 flex flex-col items-center justify-center text-center min-h-80 gap-2"
      >
        <span className="t-disc" aria-hidden="true">
          <FiMail className="size-4" />
        </span>
        <p className="text-[14px] font-semibold text-(--t-text)">
          Ninguna consulta seleccionada
        </p>
        <p className="text-[12.5px] text-(--t-muted) max-w-[30ch]">
          Seleccioná un mensaje de la bandeja para ver el detalle y responder.
        </p>
      </aside>
    );
  }

  const waHref = buildWhatsAppUrl(
    message.phone ?? null,
    `Hola ${message.name}, te escribimos desde ${companyBrandName} en respuesta a tu consulta "${message.subject}".`,
  );

  return (
    <aside
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 min-w-0 space-y-4"
    >
      <div className="t-chead">
        <span className="t-disc text-[12px] font-bold">
          {getInitials(message.name, message.email)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[15.5px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
              {message.name}
            </h2>
            <span
              className={`t-pill t-pill-dot shrink-0 ${CONTACT_STATUS_PILL[message.status]}`}
            >
              {CONTACT_STATUS_LABELS[message.status]}
            </span>
          </div>
          <p className="text-[12px] text-(--t-muted) flex items-center gap-1.5 mt-0.5 tabular-nums">
            <FiClock className="size-3 shrink-0" />
            <span className="truncate">
              {formatContactDate(message.createdAt)}
            </span>
          </p>
        </div>
      </div>

      <ContactMessageDetailBody
        message={message}
        updating={updating}
        onStatusChange={onStatusChange}
      />

      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-(--t-line)">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="t-btn"
        >
          <FiMessageCircle className="size-4 shrink-0" />
          <span>WhatsApp</span>
        </a>
        <a href={buildContactMailtoHref(message)} className="t-btn-primary">
          <FiMail className="size-4 shrink-0" />
          <span>Responder</span>
        </a>
      </div>
    </aside>
  );
}

interface ContactMessageDrawerProps {
  message: ContactMessage | null;
  companyBrandName: string;
  updating: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: ContactMessageStatus) => void;
}

export function ContactMessageDrawer({
  message,
  companyBrandName,
  updating,
  onClose,
  onStatusChange,
}: ContactMessageDrawerProps) {
  const waHref = message
    ? buildWhatsAppUrl(
        message.phone ?? null,
        `Hola ${message.name}, te escribimos desde ${companyBrandName} en respuesta a tu consulta "${message.subject}".`,
      )
    : "";

  return (
    <ModalDialog
      isOpen={Boolean(message)}
      onClose={onClose}
      variant="drawer"
      ariaLabel={message ? `Mensaje de ${message.name}` : undefined}
    >
      {message && (
        <aside className="t-drawer">
          <div className="flex items-center justify-between px-5 py-4 border-b border-(--t-line) gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="t-disc text-[12px] font-bold">
                {getInitials(message.name, message.email)}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-[16px] font-semibold text-(--t-text) truncate">
                    {message.name}
                  </h2>
                  <span
                    className={`t-pill t-pill-dot shrink-0 ${CONTACT_STATUS_PILL[message.status]}`}
                  >
                    {CONTACT_STATUS_LABELS[message.status]}
                  </span>
                </div>
                <p className="text-[12px] text-(--t-muted) flex items-center gap-1.5 mt-0.5 tabular-nums">
                  <FiClock className="size-3 shrink-0" />
                  <span>{formatContactDate(message.createdAt)}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="t-ibtn shrink-0"
              aria-label="Cerrar"
            >
              <FiX className="size-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            <ContactMessageDetailBody
              message={message}
              updating={updating}
              onStatusChange={onStatusChange}
            />
          </div>

          <div className="t-modal-footer-bar">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="t-btn"
            >
              <FiMessageCircle className="size-4 shrink-0" />
              <span>WhatsApp</span>
            </a>
            <a href={buildContactMailtoHref(message)} className="t-btn-primary">
              <FiMail className="size-4 shrink-0" />
              <span>Responder por email</span>
            </a>
          </div>
        </aside>
      )}
    </ModalDialog>
  );
}
