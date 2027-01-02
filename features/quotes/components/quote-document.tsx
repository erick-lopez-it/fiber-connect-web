"use client";

import Image from "next/image";
import { readCompanySettings } from "@/shared/hooks/use-company-settings";
import { formatCurrency } from "@/shared/utils/formatters";
import {
  buildWhatsAppUrl,
  renderWhatsAppTemplate,
} from "@/shared/utils/whatsapp-templates";
import {
  calculateQuoteTotals,
  type Quote,
  type QuoteStatus,
} from "../quotes.types";

export interface CompanyPrintInfo {
  brandName: string;
  phone: string;
  address: string;
  legalName?: string;
  email?: string;
}

export function readCompanyPrintInfo(): CompanyPrintInfo {
  return readCompanySettings();
}

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  DRAFT: "Borrador",
  SENT: "Enviado",
  APPROVED: "Aprobado",
  REJECTED: "Rechazado",
};

export const QUOTE_STATUS_PILLS: Record<QuoteStatus, string> = {
  DRAFT: "t-pill-neutral",
  SENT: "t-pill-warn",
  APPROVED: "t-pill-good",
  REJECTED: "t-pill-bad",
};

export function buildQuoteWhatsAppUrl(
  quote: Quote,
  introTemplate?: string,
  companyName = "Fiber Connect",
): string {
  const totals = calculateQuoteTotals(
    quote.items,
    quote.discountPercent,
    quote.taxPercent,
  );
  const intro = introTemplate
    ? renderWhatsAppTemplate(introTemplate, {
        cliente: quote.customerName || "",
        orden: quote.quoteNumber,
        proyecto: quote.title || "Presupuesto",
        total: formatCurrency(totals.total),
        empresa: companyName,
      })
    : `Hola${quote.customerName ? ` ${quote.customerName}` : ""}, te enviamos el presupuesto *${quote.quoteNumber}* de ${companyName}:`;

  const lines = [
    intro,
    quote.title && !introTemplate ? `Proyecto: ${quote.title}` : "",
    ...quote.items.map(
      (it) =>
        `• ${it.name} x${it.quantity} — ${formatCurrency(it.quantity * it.unitPrice)}`,
    ),
    quote.discountPercent > 0
      ? `Descuento (${quote.discountPercent}%): -${formatCurrency(totals.discountAmount)}`
      : "",
    quote.taxPercent > 0
      ? `IVA (${quote.taxPercent}%): ${formatCurrency(totals.taxAmount)}`
      : "",
    `*Total: ${formatCurrency(totals.total)}*`,
    quote.validUntil
      ? `Válido hasta: ${new Date(`${quote.validUntil}T00:00:00`).toLocaleDateString("es-AR")}`
      : "",
    quote.paymentTerms ? `Condiciones: ${quote.paymentTerms}` : "",
  ].filter(Boolean);

  return buildWhatsAppUrl(quote.customerPhone, lines.join("\n"));
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatInvoiceDate(iso?: string): string {
  if (!iso) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed);
}

export function printQuoteDocument(
  quote: Quote,
  company: CompanyPrintInfo,
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const totals = calculateQuoteTotals(
    quote.items,
    quote.discountPercent,
    quote.taxPercent,
  );

  const rowsHtml = quote.items
    .map(
      (item) => `
      <tr>
        <td>
          <strong>${escapeHtml(item.name || "Ítem")}</strong>
          ${item.description ? `<div class="desc">${escapeHtml(item.description)}</div>` : ""}
        </td>
        <td class="num">${escapeHtml(String(item.quantity))}</td>
        <td class="num">${escapeHtml(formatCurrency(item.unitPrice))}</td>
        <td class="num"><strong>${escapeHtml(formatCurrency(item.quantity * item.unitPrice))}</strong></td>
      </tr>`,
    )
    .join("");

  const companyLine1 = [company.legalName, company.address]
    .filter((part): part is string => Boolean(part?.trim()))
    .map(escapeHtml)
    .join(" · ");
  const companyLine2 = [company.phone, company.email]
    .filter((part): part is string => Boolean(part?.trim()))
    .map(escapeHtml)
    .join(" · ");
  const referenceTitle = quote.title.trim();

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(quote.quoteNumber)} - ${escapeHtml(company.brandName)}</title>
<style>
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #111; margin: 0; padding: 36px; background: #fff; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 18px; border-bottom: 1px solid #d4d4d8; margin-bottom: 18px; }
  .brand { display: flex; align-items: flex-start; gap: 12px; }
  .brand img { width: 38px; height: 38px; object-fit: contain; }
  .brand h1 { margin: 0; font-size: 18px; letter-spacing: -0.015em; }
  .muted { color: #555; font-size: 11.5px; margin: 2px 0 0; }
  .meta { text-align: right; font-variant-numeric: tabular-nums; }
  .meta .num-code { font-size: 15px; font-weight: 700; margin: 0; }
  .client { padding-bottom: 16px; border-bottom: 1px solid #e4e4e7; margin-bottom: 18px; font-size: 12.5px; line-height: 1.5; }
  .client span { color: #555; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12.5px; }
  th { text-align: left; font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #555; border-bottom: 1px solid #a1a1aa; padding: 8px 6px; }
  td { padding: 10px 6px; border-bottom: 1px solid #e4e4e7; vertical-align: top; }
  .desc { color: #666; font-size: 11.5px; margin-top: 2px; }
  .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .totals { width: 240px; margin-left: auto; font-size: 12.5px; font-variant-numeric: tabular-nums; }
  .totals .row { display: flex; justify-content: space-between; padding: 4px 0; color: #444; }
  .totals .grand { border-top: 2px solid #111; margin-top: 6px; padding-top: 8px; font-size: 15.5px; font-weight: 700; color: #111; }
  .notes { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e4e4e7; font-size: 12px; color: #555; }
  @media print { body { padding: 16px; } }
</style>
</head>
<body>
  <div class="head">
    <div class="brand">
      <img src="${escapeHtml(window.location.origin)}/logo.svg" alt="${escapeHtml(company.brandName)}" />
      <div>
        <h1>${escapeHtml(company.brandName)}</h1>
        ${companyLine1 ? `<p class="muted">${companyLine1}</p>` : ""}
        ${companyLine2 ? `<p class="muted">${companyLine2}</p>` : ""}
      </div>
    </div>
    <div class="meta">
      <p class="num-code">N.º ${escapeHtml(quote.quoteNumber)}</p>
      <p class="muted">Fecha: ${escapeHtml(formatInvoiceDate(quote.issuedAt))}</p>
      ${quote.validUntil ? `<p class="muted">Vencimiento: ${escapeHtml(formatInvoiceDate(quote.validUntil))}</p>` : ""}
    </div>
  </div>
  <div class="client">
    <div><span>Cliente:</span> <strong>${escapeHtml(quote.customerName.trim() || "—")}</strong></div>
    ${quote.customerPhone ? `<div><span>Teléfono:</span> ${escapeHtml(quote.customerPhone)}</div>` : ""}
    ${quote.customerEmail ? `<div><span>Email:</span> ${escapeHtml(quote.customerEmail)}</div>` : ""}
    ${quote.customerAddress ? `<div><span>Dirección:</span> ${escapeHtml(quote.customerAddress)}</div>` : ""}
    ${referenceTitle ? `<div><span>Asunto:</span> ${escapeHtml(referenceTitle)}</div>` : ""}
  </div>
  <table>
    <thead>
      <tr>
        <th>Descripción</th>
        <th class="num">Cant.</th>
        <th class="num">Precio unit.</th>
        <th class="num">Subtotal</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="totals">
    <div class="row"><span>Subtotal</span><span>${escapeHtml(formatCurrency(totals.subtotal))}</span></div>
    ${quote.discountPercent > 0 ? `<div class="row"><span>Descuento (${escapeHtml(String(quote.discountPercent))}%)</span><span>-${escapeHtml(formatCurrency(totals.discountAmount))}</span></div>` : ""}
    ${quote.taxPercent > 0 ? `<div class="row"><span>IVA (${escapeHtml(String(quote.taxPercent))}%)</span><span>${escapeHtml(formatCurrency(totals.taxAmount))}</span></div>` : ""}
    <div class="row grand"><span>Total</span><span>${escapeHtml(formatCurrency(totals.total))}</span></div>
  </div>
  ${quote.paymentTerms || quote.notes ? `<div class="notes">${quote.paymentTerms ? `<div><strong>Condiciones:</strong> ${escapeHtml(quote.paymentTerms)}</div>` : ""}${quote.notes ? `<div style="margin-top:${quote.paymentTerms ? "4px" : "0"}"><strong>Notas:</strong> ${escapeHtml(quote.notes)}</div>` : ""}</div>` : ""}
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "allow-same-origin allow-modals");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";

  const cleanup = () => {
    iframe.remove();
  };

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }
    win.addEventListener("afterprint", cleanup, { once: true });
    win.focus();
    win.print();
    window.setTimeout(cleanup, 60_000);
  };

  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}

export default function QuoteDocument({
  quote,
  company,
}: {
  quote: Quote;
  company: CompanyPrintInfo;
}) {
  const totals = calculateQuoteTotals(
    quote.items,
    quote.discountPercent,
    quote.taxPercent,
  );
  const contactLine = [company.phone, company.email]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" · ");
  const referenceTitle = quote.title.trim();

  return (
    <div className="t-paper p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-black/15">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Image
            src="/logo.svg"
            alt={company.brandName}
            width={36}
            height={36}
            className="size-9 object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[15px] font-bold tracking-[-0.015em] text-[#111111] truncate">
              {company.brandName}
            </p>
            {company.legalName?.trim() && (
              <p className="text-[11px] text-[#555555] truncate">
                {company.legalName.trim()}
              </p>
            )}
            {company.address?.trim() && (
              <p className="text-[11px] text-[#555555] truncate">
                {company.address.trim()}
              </p>
            )}
            {contactLine && (
              <p className="text-[11px] text-[#555555] break-all">
                {contactLine}
              </p>
            )}
          </div>
        </div>

        <div className="text-right shrink-0 tabular-nums space-y-0.5">
          <p className="text-[14.5px] font-bold text-[#111111]">
            N.º {quote.quoteNumber}
          </p>
          <p className="text-[11.5px] text-[#555555]">
            Fecha: {formatInvoiceDate(quote.issuedAt)}
          </p>
          {quote.validUntil && (
            <p className="text-[11.5px] text-[#555555]">
              Vencimiento: {formatInvoiceDate(quote.validUntil)}
            </p>
          )}
        </div>
      </div>

      <div className="pb-4 border-b border-black/10 text-[12px] space-y-1 text-[#111111]">
        <p>
          <span className="text-[#555555]">Cliente:</span>{" "}
          <span className="font-semibold">
            {quote.customerName.trim() || "—"}
          </span>
        </p>
        {quote.customerPhone && (
          <p>
            <span className="text-[#555555]">Teléfono:</span>{" "}
            {quote.customerPhone}
          </p>
        )}
        {quote.customerEmail && (
          <p className="truncate">
            <span className="text-[#555555]">Email:</span> {quote.customerEmail}
          </p>
        )}
        {quote.customerAddress && (
          <p className="truncate">
            <span className="text-[#555555]">Dirección:</span>{" "}
            {quote.customerAddress}
          </p>
        )}
        {referenceTitle && (
          <p className="truncate">
            <span className="text-[#555555]">Asunto:</span> {referenceTitle}
          </p>
        )}
      </div>

      <table className="w-full border-collapse text-left text-[12px]">
        <thead className="border-b border-black/20 text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#555555]">
          <tr>
            <th className="py-2 pr-2">Descripción</th>
            <th className="py-2 px-2 text-right">Cant.</th>
            <th className="py-2 px-2 text-right">Precio unit.</th>
            <th className="py-2 pl-2 text-right">Subtotal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/8">
          {quote.items.length === 0 ? (
            <tr>
              <td
                colSpan={4}
                className="py-6 text-center text-[12px] text-[#777777]"
              >
                Sin ítems cargados
              </td>
            </tr>
          ) : (
            quote.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5 pr-2 align-top">
                  <p className="font-medium text-[#111111] leading-snug">
                    {item.name || "Ítem sin título"}
                  </p>
                  {item.description && (
                    <p className="text-[11px] text-[#666666] mt-0.5 leading-snug">
                      {item.description}
                    </p>
                  )}
                </td>
                <td className="py-2.5 px-2 text-right align-top tabular-nums text-[#555555] whitespace-nowrap">
                  {item.quantity}
                </td>
                <td className="py-2.5 px-2 text-right align-top tabular-nums text-[#555555] whitespace-nowrap">
                  {formatCurrency(item.unitPrice)}
                </td>
                <td className="py-2.5 pl-2 text-right align-top font-semibold text-[#111111] tabular-nums whitespace-nowrap">
                  {formatCurrency(item.quantity * item.unitPrice)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="ml-auto w-full max-w-[230px] space-y-1.5 text-[12.5px] tabular-nums">
        <div className="flex justify-between text-[#555555]">
          <span>Subtotal</span>
          <span>{formatCurrency(totals.subtotal)}</span>
        </div>
        {quote.discountPercent > 0 && (
          <div className="flex justify-between text-[#555555]">
            <span>Descuento ({quote.discountPercent}%)</span>
            <span>-{formatCurrency(totals.discountAmount)}</span>
          </div>
        )}
        {quote.taxPercent > 0 && (
          <div className="flex justify-between text-[#555555]">
            <span>IVA ({quote.taxPercent}%)</span>
            <span>{formatCurrency(totals.taxAmount)}</span>
          </div>
        )}
        <div className="pt-2 mt-1 border-t-2 border-[#111111] flex justify-between items-baseline text-[15px] font-bold text-[#111111]">
          <span>Total</span>
          <span>{formatCurrency(totals.total)}</span>
        </div>
      </div>

      {(quote.paymentTerms || quote.notes) && (
        <div className="border-t border-black/10 pt-3 space-y-1 text-[11.5px] text-[#555555]">
          {quote.paymentTerms && (
            <p>
              <strong className="text-[#111111]">Condiciones:</strong>{" "}
              {quote.paymentTerms}
            </p>
          )}
          {quote.notes && (
            <p>
              <strong className="text-[#111111]">Notas:</strong> {quote.notes}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
