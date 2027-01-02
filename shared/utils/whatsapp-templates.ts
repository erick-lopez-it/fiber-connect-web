export interface WhatsAppTemplates {
  orderConfirm: string;
  techOnWay: string;
  paymentReminder: string;
  quoteSend: string;
}

export const WHATSAPP_TEMPLATES_KEY = "fc_whatsapp_templates_v1";
export const WHATSAPP_TEMPLATES_EVENT = "fc-whatsapp-templates-change";

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplates = {
  orderConfirm:
    "Hola {cliente}, te contactamos de {empresa} por tu orden {orden}. ¡Gracias por tu compra!",
  techOnWay:
    "Hola {cliente}, nuestro técnico de {empresa} está en camino para realizar {servicio} ({fecha} {hora}).",
  paymentReminder:
    "Hola {cliente}, te recordamos desde {empresa} el saldo pendiente de {total} correspondiente a {orden}.",
  quoteSend:
    "Hola {cliente}, te enviamos el presupuesto {orden} de {empresa} por {proyecto}.",
};

export function renderWhatsAppTemplate(
  template: string,
  vars: Record<string, string | number | null | undefined>,
): string {
  return template.replace(
    /\{\{?([a-zA-Z0-9_]+)\}?\}/g,
    (_match, key: string) => {
      const val = vars[key];
      if (val === undefined || val === null) return "";
      return String(val);
    },
  );
}

export function buildWhatsAppUrl(
  phone: string | null | undefined,
  message: string,
): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  const encoded = encodeURIComponent(message);
  return digits.length >= 7
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function readWhatsAppTemplates(): WhatsAppTemplates {
  if (typeof window === "undefined") return DEFAULT_WHATSAPP_TEMPLATES;
  try {
    const raw = window.localStorage.getItem(WHATSAPP_TEMPLATES_KEY);
    if (!raw) return DEFAULT_WHATSAPP_TEMPLATES;
    const parsed = JSON.parse(raw) as Partial<WhatsAppTemplates>;
    return { ...DEFAULT_WHATSAPP_TEMPLATES, ...parsed };
  } catch {
    return DEFAULT_WHATSAPP_TEMPLATES;
  }
}

export function saveWhatsAppTemplates(next: WhatsAppTemplates): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WHATSAPP_TEMPLATES_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(WHATSAPP_TEMPLATES_EVENT));
  } catch {}
}
