import type { CustomerSummary } from "@/features/customers/customers.utils";
import type {
  ProductOrder,
  ServiceOrder,
} from "@/features/orders/orders.types";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { formatCurrency } from "@/shared/utils/formatters";
import { buildWhatsAppUrl } from "@/shared/utils/whatsapp-templates";
import type { useWhatsAppLibrary } from "./hooks/use-whatsapp-library";
import type {
  WhatsAppActiveFormats,
  WhatsAppCategoryFilter,
  WhatsAppFormatMarker,
  WhatsAppLaunchPayload,
  WhatsAppSendLogEntry,
  WhatsAppTemplateItem,
} from "./whatsapp.utils";
import { WHATSAPP_FORMAT_MARKERS } from "./whatsapp.utils";

export function filterWhatsAppTemplates(
  templates: WhatsAppTemplateItem[],
  searchTerm: string,
  categoryFilter: WhatsAppCategoryFilter,
): WhatsAppTemplateItem[] {
  const q = searchTerm.trim().toLowerCase();
  return templates
    .toSorted((a, b) => Number(b.favorite) - Number(a.favorite))
    .filter((t) => {
      if (categoryFilter !== "ALL" && t.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) || t.body.toLowerCase().includes(q)
      );
    });
}

export function validateWhatsAppTemplateDraft(
  name: string,
  body: string,
): { name?: string; body?: string } {
  const errors: { name?: string; body?: string } = {};
  if (!name.trim()) errors.name = "Este campo es obligatorio";
  else if (name.trim().length < 2)
    errors.name = "Debe tener al menos 2 caracteres";
  if (!body.trim()) errors.body = "Este campo es obligatorio";
  else if (body.trim().length < 5)
    errors.body = "Debe tener al menos 5 caracteres";
  return errors;
}

const WHATSAPP_PREVIEW_VALID_DAYS = 15;

function formatPreviewValidUntil(): string {
  const date = new Date();
  date.setDate(date.getDate() + WHATSAPP_PREVIEW_VALID_DAYS);
  return date.toLocaleDateString("es-AR");
}

export function buildWhatsAppPreviewContext(
  customers: CustomerSummary[],
  previewTargetKey: string,
  companyBrandName: string,
  companyPhone: string,
) {
  const validUntil = formatPreviewValidUntil();
  const customer = customers.find((c) => c.key === previewTargetKey);
  if (!customer) {
    const total = formatCurrency(84500);
    return {
      customerName: "Usuario",
      phone: companyPhone,
      vars: {
        cliente: "Usuario",
        customerName: "Usuario",
        orden: "#1048",
        orderNumber: "#1048",
        quoteNumber: "P-1048",
        total,
        proyecto: "Instalación 4 cámaras",
        project: "Instalación 4 cámaras",
        servicio: "Tendido fibra óptica",
        serviceName: "Tendido fibra óptica",
        fecha: "27/11/2026",
        date: "27/11/2026",
        hora: "10:30",
        time: "10:30",
        validUntil,
        empresa: companyBrandName,
        brandName: companyBrandName,
        companyName: companyBrandName,
        phone: companyPhone,
        email: "",
      },
    };
  }
  const latestOrder = customer.orders[0];
  const svc = latestOrder?.originalServiceOrder;
  const orderLabel = latestOrder ? `#${latestOrder.orderNumber}` : "#0000";
  const totalLabel = formatCurrency(
    customer.pendingAmount > 0 ? customer.pendingAmount : customer.totalSpent,
  );
  const projectLabel = svc?.serviceName ?? "Pedido";
  const serviceLabel = svc?.serviceName ?? "Instalación técnica";
  const dateLabel =
    svc?.preferredDate ?? new Date().toLocaleDateString("es-AR");
  const timeLabel = svc?.preferredTime ?? "10:00";
  return {
    customerName: customer.name,
    phone: customer.phone ?? "",
    vars: {
      cliente: customer.name,
      customerName: customer.name,
      orden: orderLabel,
      orderNumber: orderLabel,
      quoteNumber: orderLabel,
      total: totalLabel,
      proyecto: projectLabel,
      project: projectLabel,
      servicio: serviceLabel,
      serviceName: serviceLabel,
      fecha: dateLabel,
      date: dateLabel,
      hora: timeLabel,
      time: timeLabel,
      validUntil,
      empresa: companyBrandName,
      brandName: companyBrandName,
      companyName: companyBrandName,
      phone: customer.phone ?? "",
      email: customer.email ?? "",
    },
  };
}

export function applyTextareaSnippet(
  el: HTMLTextAreaElement | null,
  currentValue: string,
  snippet: string,
  onChange: (next: string) => void,
) {
  if (!el) {
    onChange(`${currentValue}${snippet}`);
    return;
  }
  const start = el.selectionStart ?? currentValue.length;
  const end = el.selectionEnd ?? currentValue.length;
  onChange(currentValue.slice(0, start) + snippet + currentValue.slice(end));
  requestAnimationFrame(() => {
    el.focus();
    const pos = start + snippet.length;
    el.setSelectionRange(pos, pos);
  });
}

export interface WhatsAppFormatBounds {
  open: number;
  close: number;
}

export interface WhatsAppFormatToggleResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function createEmptyWhatsAppFormats(): WhatsAppActiveFormats {
  return { "*": false, _: false, "~": false, "`": false };
}

/**
 * Devuelve los índices del par de marcadores que envuelve a la selección
 * (o al cursor) dentro de una misma línea, o null si no está formateada.
 */
export function findEnclosingWhatsAppFormat(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  marker: WhatsAppFormatMarker,
): WhatsAppFormatBounds | null {
  const start = clamp(selectionStart, 0, text.length);
  const end = clamp(selectionEnd, start, text.length);
  if (text.slice(start, end).includes("\n")) return null;

  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const lineEndIndex = text.indexOf("\n", end);
  const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex;

  const markerIndexes: number[] = [];
  for (let index = lineStart; index < lineEnd; index++) {
    if (text[index] === marker) markerIndexes.push(index);
  }
  if (markerIndexes.length < 2) return null;

  const beforeStart = markerIndexes.filter((index) => index < start);
  if (
    end - start >= 2 &&
    text[start] === marker &&
    text[end - 1] === marker &&
    beforeStart.length % 2 === 0
  ) {
    return { open: start, close: end - 1 };
  }

  if (beforeStart.length % 2 === 0) return null;
  const open = beforeStart[beforeStart.length - 1];
  const close = markerIndexes.find((index) => index >= end);
  if (open === undefined || close === undefined) return null;
  return { open, close };
}

export interface WhatsAppFormatMatch extends WhatsAppFormatBounds {
  marker: WhatsAppFormatMarker;
}

export function findEnclosingWhatsAppFormats(
  text: string,
  selectionStart: number,
  selectionEnd: number,
): WhatsAppFormatMatch[] {
  const start = clamp(selectionStart, 0, text.length);
  const end = clamp(selectionEnd, start, text.length);
  const matches: WhatsAppFormatMatch[] = [];
  for (const marker of WHATSAPP_FORMAT_MARKERS) {
    const bounds = findEnclosingWhatsAppFormat(text, start, end, marker);
    if (bounds) matches.push({ marker, ...bounds });
  }
  return matches.toSorted((a, b) => {
    const spanDiff = a.close - a.open - (b.close - b.open);
    if (spanDiff !== 0) return spanDiff;
    return (
      WHATSAPP_FORMAT_MARKERS.indexOf(a.marker) -
      WHATSAPP_FORMAT_MARKERS.indexOf(b.marker)
    );
  });
}

export function getActiveWhatsAppFormats(
  text: string,
  selectionStart: number,
  selectionEnd: number,
): WhatsAppActiveFormats {
  const active = createEmptyWhatsAppFormats();
  const [innermost] = findEnclosingWhatsAppFormats(
    text,
    selectionStart,
    selectionEnd,
  );
  if (innermost) active[innermost.marker] = true;
  return active;
}

function removeMarkerBounds(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  boundsList: WhatsAppFormatBounds[],
): WhatsAppFormatToggleResult {
  const start = clamp(selectionStart, 0, text.length);
  const end = clamp(selectionEnd, start, text.length);
  const removedIndexes = new Set<number>();
  for (const { open, close } of boundsList) {
    removedIndexes.add(open);
    removedIndexes.add(close);
  }

  let value = "";
  for (let index = 0; index < text.length; index++) {
    if (!removedIndexes.has(index)) value += text[index];
  }

  const removedBefore = (position: number) => {
    let count = 0;
    for (const index of removedIndexes) {
      if (index < position) count += 1;
    }
    return count;
  };

  const nextStart = clamp(start - removedBefore(start), 0, value.length);
  const nextEnd = clamp(end - removedBefore(end), nextStart, value.length);
  return { value, selectionStart: nextStart, selectionEnd: nextEnd };
}

function wrapTextWithMarker(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  marker: WhatsAppFormatMarker,
): WhatsAppFormatToggleResult {
  const start = clamp(selectionStart, 0, value.length);
  const end = clamp(selectionEnd, start, value.length);
  const selected = value.slice(start, end);
  return {
    value: `${value.slice(0, start)}${marker}${selected}${marker}${value.slice(end)}`,
    selectionStart: start + 1,
    selectionEnd: start + 1 + selected.length,
  };
}

/**
 * Aplica o quita el formato sobre la selección actual de forma exclusiva:
 * - Si el formato ya está activo, se quita (nunca se anida otro formato).
 * - Si había otro formato activo, se reemplaza por el nuevo.
 * - Sin texto seleccionado pero dentro de un texto formateado, cambia el
 *   formato de todo ese texto; fuera de él inserta un par vacío y deja el
 *   cursor en el medio (nunca agrega un texto de relleno).
 */
export function toggleWhatsAppFormat(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  marker: WhatsAppFormatMarker,
): WhatsAppFormatToggleResult {
  const start = clamp(selectionStart, 0, text.length);
  const end = clamp(selectionEnd, start, text.length);
  const enclosing = findEnclosingWhatsAppFormats(text, start, end);
  const active = enclosing[0];

  if (active && active.marker === marker) {
    return removeMarkerBounds(text, start, end, enclosing);
  }

  const isCollapsed = start === end;
  if (isCollapsed && enclosing.length > 0) {
    const innermost = enclosing[0];
    const unwrapped = removeMarkerBounds(
      text,
      innermost.open + 1,
      innermost.close,
      enclosing,
    );
    return wrapTextWithMarker(
      unwrapped.value,
      unwrapped.selectionStart,
      unwrapped.selectionEnd,
      marker,
    );
  }

  const unwrapped = removeMarkerBounds(text, start, end, enclosing);
  return wrapTextWithMarker(
    unwrapped.value,
    unwrapped.selectionStart,
    unwrapped.selectionEnd,
    marker,
  );
}

export function applyTextareaWrap(
  el: HTMLTextAreaElement | null,
  currentValue: string,
  marker: WhatsAppFormatMarker,
  onChange: (next: string) => void,
): WhatsAppFormatToggleResult | null {
  if (!el) return null;
  const start = el.selectionStart ?? currentValue.length;
  const end = el.selectionEnd ?? start;
  const result = toggleWhatsAppFormat(currentValue, start, end, marker);
  onChange(result.value);
  requestAnimationFrame(() => {
    el.focus();
    el.setSelectionRange(result.selectionStart, result.selectionEnd);
  });
  return result;
}

export function computeWhatsAppQueues(
  productOrders: ProductOrder[] | undefined,
  serviceOrders: ServiceOrder[] | undefined,
  customers: CustomerSummary[],
) {
  const pendingProductQueue = (productOrders ?? []).filter(
    (o) => !o.whatsappSent && o.status !== "CANCELLED",
  );
  const activeServiceVisits = (serviceOrders ?? []).filter(
    (o) => o.status !== "CANCELLED" && o.status !== "COMPLETED",
  );
  const pendingDebtCustomers = customers.filter(
    (c) => c.pendingAmount > 0 && Boolean(c.phone),
  );
  return {
    pendingProductQueue,
    activeServiceVisits,
    pendingDebtCustomers,
    queueTotalCount:
      pendingProductQueue.length +
      activeServiceVisits.length +
      pendingDebtCustomers.length,
  };
}

export function openWhatsAppChatAndLog(
  opts: WhatsAppLaunchPayload,
  recordSend: (
    entry: Omit<WhatsAppSendLogEntry, "id" | "sentAt">,
  ) => Promise<void>,
  showError: (title: string, message?: string) => void,
) {
  const url = buildWhatsAppUrl(opts.phone, opts.message);
  void recordSend({
    templateId: opts.templateId,
    templateName: opts.templateName,
    customerName: opts.customerName,
    phone: opts.phone ?? "Sin celular",
    preview: opts.message,
  }).catch((err) => {
    showError(
      "Historial no registrado",
      getErrorMessage(err, "No se pudo registrar el envío"),
    );
  });
  window.open(url, "_blank", "noopener,noreferrer");
}

export async function runWhatsAppAction(
  action: () => Promise<void>,
  errorTitle: string,
  fallback: string,
  showError: (title: string, message?: string) => void,
) {
  try {
    await action();
  } catch (err) {
    showError(errorTitle, getErrorMessage(err, fallback));
  }
}

export async function copyWhatsAppPreview(
  text: string,
  showSuccess: (title: string, message?: string) => void,
  showError: (title: string, message?: string) => void,
) {
  try {
    await navigator.clipboard.writeText(text);
    showSuccess("Mensaje copiado al portapapeles");
  } catch {
    showError("Error", "No se pudo copiar el mensaje");
  }
}

export type WhatsAppLibraryHandle = ReturnType<typeof useWhatsAppLibrary>;

export interface UseWhatsAppEditorOptions {
  library: WhatsAppLibraryHandle;
  customers: CustomerSummary[];
  companyBrandName: string;
  companyPhone: string;
  searchTerm: string;
  onActivateTemplatesTab: () => void;
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
}
