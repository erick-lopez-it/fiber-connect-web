export const WEBHOOK_EVENT_TYPES = [
  "order.created",
  "order.status_changed",
  "order.cancelled",
  "quote.approved",
  "quote.converted",
  "contact.received",
  "whatsapp.sent",
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

export const WEBHOOK_EVENT_LABELS: Record<WebhookEventType, string> = {
  "order.created": "Orden creada",
  "order.status_changed": "Estado de orden actualizado",
  "order.cancelled": "Orden cancelada",
  "quote.approved": "Presupuesto aprobado",
  "quote.converted": "Presupuesto convertido",
  "contact.received": "Consulta de contacto recibida",
  "whatsapp.sent": "Mensaje de WhatsApp enviado",
};

export type WebhookDeliveryStatus = "pending" | "succeeded" | "failed";

export const WEBHOOK_DELIVERY_STATUS_OPTIONS: ReadonlyArray<{
  id: "" | WebhookDeliveryStatus;
  label: string;
}> = [
  { id: "", label: "Todos los estados" },
  { id: "pending", label: "Pendiente" },
  { id: "succeeded", label: "Entregado" },
  { id: "failed", label: "Fallido" },
];

export const WEBHOOK_DELIVERY_STATUS_LABELS: Record<
  WebhookDeliveryStatus,
  string
> = {
  pending: "Pendiente",
  succeeded: "Entregado",
  failed: "Fallido",
};

export const WEBHOOK_DELIVERY_STATUS_PILL: Record<
  WebhookDeliveryStatus,
  string
> = {
  pending: "t-pill-warn",
  succeeded: "t-pill-good",
  failed: "t-pill-bad",
};

export interface WebhookEndpoint {
  id: string;
  url: string;
  eventTypes: string[];
  description?: string | null;
  disabled: boolean;
  secret?: string | null;
  secretPrefix?: string | null;
  createdAt?: string;
  updatedAt?: string;
  lastDeliveredAt?: string | null;
  failureCount?: number;
}

export interface CreateWebhookEndpointInput {
  url: string;
  eventTypes: WebhookEventType[];
  description?: string;
  secret?: string;
}

export interface UpdateWebhookEndpointInput {
  url?: string;
  eventTypes?: WebhookEventType[];
  description?: string;
  disabled?: boolean;
}

export interface WebhookDelivery {
  id: string;
  endpointId: string;
  endpointUrl?: string | null;
  type: string;
  status: WebhookDeliveryStatus;
  attempts?: number;
  attemptCount?: number;
  statusCode?: number | null;
  responseStatus?: number | null;
  lastError?: string | null;
  error?: string | null;
  createdAt: string;
  deliveredAt?: string | null;
  nextAttemptAt?: string | null;
}

export interface WebhookDeliveriesFilter {
  endpointId?: string;
  status?: WebhookDeliveryStatus | "";
  type?: string;
  limit: number;
  offset: number;
}

function isPrivateIpv4(host: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) return false;
  const a = Number(match[1]);
  const b = Number(match[2]);
  const c = Number(match[3]);
  const d = Number(match[4]);
  if (a > 255 || b > 255 || c > 255 || d > 255) return false;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function isBlockedWebhookHost(bareHost: string): boolean {
  if (
    bareHost === "localhost" ||
    bareHost.endsWith(".localhost") ||
    bareHost.endsWith(".local") ||
    bareHost.endsWith(".internal") ||
    bareHost === "0.0.0.0"
  ) {
    return true;
  }

  if (isPrivateIpv4(bareHost)) {
    return true;
  }

  if (bareHost.includes(":")) {
    if (bareHost === "::1" || bareHost === "::") return true;
    if (/^f[cd][0-9a-f]{2}:/i.test(bareHost)) return true; // fc00::/7
    if (/^fe[89ab][0-9a-f]:/i.test(bareHost)) return true; // fe80::/10

    const mappedHex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(bareHost);
    if (mappedHex?.[1] && mappedHex[2]) {
      const hi = Number.parseInt(mappedHex[1], 16);
      const lo = Number.parseInt(mappedHex[2], 16);
      const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      if (isPrivateIpv4(ipv4)) return true;
    } else if (
      bareHost.startsWith("::ffff:") &&
      isPrivateIpv4(bareHost.slice(7))
    ) {
      return true;
    }
  }

  return false;
}

export function isValidWebhookUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.username || parsed.password) {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
    const bareHost =
      hostname.startsWith("[") && hostname.endsWith("]")
        ? hostname.slice(1, -1)
        : hostname;
    if (!bareHost) {
      return false;
    }

    const isProduction = process.env.NODE_ENV === "production";
    const isDevLoopback =
      !isProduction && (bareHost === "localhost" || bareHost === "127.0.0.1");

    if (parsed.protocol === "http:") {
      return isDevLoopback;
    }
    if (parsed.protocol !== "https:") {
      return false;
    }

    if (isDevLoopback) {
      return true;
    }

    return !isBlockedWebhookHost(bareHost);
  } catch {
    return false;
  }
}

export function filterValidWebhookEvents(
  events?: readonly string[],
): WebhookEventType[] {
  const valid = (events ?? []).filter((ev): ev is WebhookEventType =>
    (WEBHOOK_EVENT_TYPES as readonly string[]).includes(ev),
  );
  return valid.length > 0 ? valid : [...WEBHOOK_EVENT_TYPES];
}
