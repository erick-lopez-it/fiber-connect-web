export type ContactMessageStatus = "NEW" | "READ" | "REPLIED" | "ARCHIVED";

export type ContactStatusFilter = "ALL" | ContactMessageStatus;

export const CONTACT_STATUS_ORDER: readonly ContactMessageStatus[] = [
  "NEW",
  "READ",
  "REPLIED",
  "ARCHIVED",
] as const;

export const CONTACT_STATUS_LABELS: Record<ContactMessageStatus, string> = {
  NEW: "Nuevo",
  READ: "Leído",
  REPLIED: "Respondido",
  ARCHIVED: "Archivado",
};

export const CONTACT_STATUS_PILL: Record<ContactMessageStatus, string> = {
  NEW: "t-pill-warn",
  READ: "t-pill-neutral",
  REPLIED: "t-pill-good",
  ARCHIVED: "t-pill-neutral",
};

export const CONTACT_FILTER_CHIPS: ReadonlyArray<{
  id: ContactStatusFilter;
  label: string;
}> = [
  { id: "ALL", label: "Todos" },
  { id: "NEW", label: "Nuevos" },
  { id: "READ", label: "Leídos" },
  { id: "REPLIED", label: "Respondidos" },
  { id: "ARCHIVED", label: "Archivados" },
];

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt: string;
  updatedAt?: string;
}

export function formatContactDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildContactMailtoHref(msg: ContactMessage): string {
  const subject = encodeURIComponent(`Re: ${msg.subject}`);
  const body = encodeURIComponent(
    `Hola ${msg.name},\n\nGracias por comunicarte con nosotros respecto a "${msg.subject}".\n\n`,
  );
  return `mailto:${encodeURIComponent(msg.email)}?subject=${subject}&body=${body}`;
}
