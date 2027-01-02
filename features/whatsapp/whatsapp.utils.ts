import type { WhatsAppTemplates } from "@/shared/utils/whatsapp-templates";

export type WhatsAppCategory =
  "ORDENES" | "AGENDA" | "COBROS" | "PRESUPUESTOS" | "GENERAL";

export interface WhatsAppTemplateItem {
  id: string;
  systemKey?: keyof WhatsAppTemplates;
  name: string;
  category: WhatsAppCategory;
  body: string;
  favorite: boolean;
  usageCount: number;
  updatedAt: string;
}

export interface WhatsAppSendLogEntry {
  id: string;
  templateId: string;
  templateName: string;
  customerName: string;
  phone: string;
  preview: string;
  sentAt: string;
}

export type WhatsAppCategoryFilter = "ALL" | WhatsAppCategory;

export interface WhatsAppLaunchPayload {
  templateId: string;
  templateName: string;
  customerName: string;
  phone: string | null | undefined;
  message: string;
}

export const WHATSAPP_CATEGORY_LABELS: Record<WhatsAppCategory, string> = {
  ORDENES: "Órdenes",
  AGENDA: "Agenda técnica",
  COBROS: "Cobros",
  PRESUPUESTOS: "Presupuestos",
  GENERAL: "General",
};

export type WhatsAppFormatMarker = "*" | "_" | "~" | "`";

export type WhatsAppActiveFormats = Record<WhatsAppFormatMarker, boolean>;

export const WHATSAPP_FORMAT_MARKERS: readonly WhatsAppFormatMarker[] = [
  "*",
  "_",
  "~",
  "`",
];

export const SUPPORTED_WHATSAPP_VARS = [
  { key: "cliente", label: "Cliente", sample: "Usuario" },
  { key: "orden", label: "Orden / Presup.", sample: "#1048" },
  { key: "total", label: "Total", sample: "$ 84.500" },
  { key: "proyecto", label: "Proyecto", sample: "Instalación 4 cámaras" },
  { key: "servicio", label: "Servicio", sample: "Tendido fibra óptica" },
  { key: "fecha", label: "Fecha", sample: "27/11/2026" },
  { key: "hora", label: "Horario", sample: "10:30" },
  { key: "validUntil", label: "Válido hasta", sample: "15/12/2026" },
  { key: "empresa", label: "Empresa", sample: "Fiber Connect" },
] as const;

const WHATSAPP_VAR_ALIASES = [
  "customerName",
  "orderNumber",
  "quoteNumber",
  "brandName",
  "companyName",
  "serviceName",
  "project",
  "date",
  "time",
  "phone",
  "email",
] as const;

const KNOWN_VAR_SET = new Set<string>([
  ...SUPPORTED_WHATSAPP_VARS.map((v) => v.key),
  ...WHATSAPP_VAR_ALIASES,
]);

export function extractUnknownTemplateVars(body: string): string[] {
  const unknown = new Set<string>();
  const regex = /\{\{?([a-zA-Z0-9_]+)\}?\}/g;
  for (const match of body.matchAll(regex)) {
    const key = match[1];
    if (key && !KNOWN_VAR_SET.has(key)) {
      unknown.add(key);
    }
  }
  return Array.from(unknown);
}

export interface WhatsAppInlineSegment {
  type: "text" | "bold" | "italic" | "strike" | "code";
  value: string;
}

const TOKEN_PATTERN = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|`[^`\n]+`)/g;

export function parseWhatsAppSegments(text: string): WhatsAppInlineSegment[] {
  if (!text) return [];
  const segments: WhatsAppInlineSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, idx) });
    }
    const token = match[0];
    if (token.startsWith("*") && token.endsWith("*")) {
      segments.push({ type: "bold", value: token.slice(1, -1) });
    } else if (token.startsWith("_") && token.endsWith("_")) {
      segments.push({ type: "italic", value: token.slice(1, -1) });
    } else if (token.startsWith("~") && token.endsWith("~")) {
      segments.push({ type: "strike", value: token.slice(1, -1) });
    } else if (token.startsWith("`") && token.endsWith("`")) {
      segments.push({ type: "code", value: token.slice(1, -1) });
    } else {
      segments.push({ type: "text", value: token });
    }
    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }

  return segments;
}
