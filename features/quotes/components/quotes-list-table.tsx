"use client";

import type { ReactNode } from "react";
import {
  FiCopy,
  FiEdit,
  FiEye,
  FiMessageCircle,
  FiPrinter,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";
import { formatCurrency } from "@/shared/utils/formatters";
import { getQuoteTotal } from "../quote-editor.utils";
import type { Quote, QuoteStatus } from "../quotes.types";
import {
  buildQuoteWhatsAppUrl,
  type CompanyPrintInfo,
  printQuoteDocument,
} from "./quote-document";

interface QuotesListTableProps {
  quotes: readonly Quote[];
  companyInfo: CompanyPrintInfo;
  quoteSendTemplate?: string;
  onPreview: (quote: Quote) => void;
  onEdit: (quote: Quote) => void;
  onConvert: (quote: Quote) => void;
  onDuplicate: (quote: Quote) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: QuoteStatus) => void;
}

const ICON_BTN_DEFAULT =
  "rounded-[9px] flex items-center justify-center text-(--t-muted) size-8 hover:text-(--t-text) hover:bg-(--t-well)";

function TableIconButton({
  onClick,
  title,
  ariaLabel,
  className = ICON_BTN_DEFAULT,
  children,
}: {
  onClick: () => void;
  title: string;
  ariaLabel: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={className}
      title={title}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

export default function QuotesListTable({
  quotes,
  companyInfo,
  quoteSendTemplate,
  onPreview,
  onEdit,
  onConvert,
  onDuplicate,
  onDelete,
  onStatusChange,
}: QuotesListTableProps) {
  return (
    <div
      data-card
      className="hidden md:block t-card rounded-[22px] overflow-hidden"
    >
      <div className="overflow-x-auto">
        <table className="t-table">
          <thead>
            <tr>
              <th>Número</th>
              <th>Cliente / Proyecto</th>
              <th className="fc-hide-md">Vigencia</th>
              <th>Total</th>
              <th>Estado</th>
              <th className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id}>
                <td>
                  <button
                    type="button"
                    onClick={() => onPreview(q)}
                    className="font-semibold text-(--t-text) cursor-pointer hover:text-(--t-primary-ink) hover:underline"
                  >
                    {q.quoteNumber}
                  </button>
                </td>
                <td>
                  <p className="font-semibold text-(--t-text)">
                    {q.customerName}
                  </p>
                  <p className="text-[11.5px] text-(--t-muted) truncate max-w-64">
                    {q.title || `${q.items.length} ítems`}
                    {q.convertedOrderNumber
                      ? ` · Orden #${q.convertedOrderNumber}`
                      : ""}
                  </p>
                </td>
                <td className="fc-hide-md text-(--t-muted)">
                  {q.validUntil || q.issuedAt}
                </td>
                <td className="font-semibold text-(--t-text) tabular-nums">
                  {formatCurrency(getQuoteTotal(q))}
                </td>
                <td>
                  <select
                    aria-label={`Estado de ${q.quoteNumber}`}
                    value={q.status}
                    onChange={(e) =>
                      onStatusChange(q.id, e.target.value as QuoteStatus)
                    }
                    className="t-select custom-select h-8.5 text-[12px] min-w-32"
                  >
                    <option value="DRAFT">Borrador</option>
                    <option value="SENT">Enviado</option>
                    <option value="APPROVED">Aprobado</option>
                    <option value="REJECTED">Rechazado</option>
                  </select>
                </td>
                <td className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <TableIconButton
                      onClick={() => onPreview(q)}
                      title="Ver / Imprimir PDF"
                      ariaLabel={`Ver ${q.quoteNumber}`}
                    >
                      <FiEye className="size-4" />
                    </TableIconButton>
                    <TableIconButton
                      onClick={() => printQuoteDocument(q, companyInfo)}
                      title="Imprimir / Guardar PDF"
                      ariaLabel={`Imprimir ${q.quoteNumber}`}
                    >
                      <FiPrinter className="size-4" />
                    </TableIconButton>
                    <a
                      href={buildQuoteWhatsAppUrl(
                        q,
                        quoteSendTemplate,
                        companyInfo.brandName,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-[9px] flex items-center justify-center text-(--t-good) size-8 hover:bg-(--t-good-soft)"
                      title="Enviar por WhatsApp"
                      aria-label={`Enviar ${q.quoteNumber} por WhatsApp`}
                    >
                      <FiMessageCircle className="size-4" />
                    </a>
                    {q.status === "APPROVED" && (
                      <TableIconButton
                        onClick={() => onConvert(q)}
                        title="Convertir en orden"
                        ariaLabel={`Convertir ${q.quoteNumber} en orden`}
                        className="rounded-[9px] flex items-center justify-center text-(--t-primary-ink) size-8 hover:bg-(--t-primary-soft)"
                      >
                        <FiShoppingBag className="size-4" />
                      </TableIconButton>
                    )}
                    <TableIconButton
                      onClick={() => onDuplicate(q)}
                      title="Duplicar"
                      ariaLabel={`Duplicar ${q.quoteNumber}`}
                    >
                      <FiCopy className="size-4" />
                    </TableIconButton>
                    <TableIconButton
                      onClick={() => onEdit(q)}
                      title="Editar"
                      ariaLabel={`Editar ${q.quoteNumber}`}
                    >
                      <FiEdit className="size-4" />
                    </TableIconButton>
                    <TableIconButton
                      onClick={() => onDelete(q.id)}
                      title="Eliminar"
                      ariaLabel={`Eliminar ${q.quoteNumber}`}
                      className="rounded-[9px] flex items-center justify-center text-(--t-bad) size-8 hover:bg-(--t-bad-soft)"
                    >
                      <FiTrash2 className="size-4" />
                    </TableIconButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
