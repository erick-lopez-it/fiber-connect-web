"use client";

import {
  FiEdit,
  FiEye,
  FiMessageCircle,
  FiPlus,
  FiSearch,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";
import { TbFileInvoice } from "react-icons/tb";
import { formatCurrency } from "@/shared/utils/formatters";
import { getQuoteTotal } from "../quote-editor.utils";
import type {
  Quote,
  QuoteCounts,
  QuoteStatus,
  StatusFilter,
} from "../quotes.types";
import {
  buildQuoteWhatsAppUrl,
  type CompanyPrintInfo,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_PILLS,
} from "./quote-document";
import QuotesListTable from "./quotes-list-table";

interface QuotesListViewProps {
  totalQuotesCount: number;
  filteredQuotes: readonly Quote[];
  counts: QuoteCounts;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  companyInfo: CompanyPrintInfo;
  quoteSendTemplate?: string;
  onStartNew: () => void;
  onPreview: (quote: Quote) => void;
  onEdit: (quote: Quote) => void;
  onConvert: (quote: Quote) => void;
  onDuplicate: (quote: Quote) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: QuoteStatus) => void;
}

const STATUS_CHIPS = [
  { id: "ALL", label: "Todos" },
  { id: "DRAFT", label: "Borradores" },
  { id: "SENT", label: "Enviados" },
  { id: "APPROVED", label: "Aprobados" },
  { id: "REJECTED", label: "Rechazados" },
] as const;

export default function QuotesListView({
  totalQuotesCount,
  filteredQuotes,
  counts,
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  companyInfo,
  quoteSendTemplate,
  onStartNew,
  onPreview,
  onEdit,
  onConvert,
  onDuplicate,
  onDelete,
  onStatusChange,
}: QuotesListViewProps) {
  return (
    <div className="space-y-3.5">
      <div
        data-card
        className="t-card rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center"
      >
        <div className="relative w-full lg:max-w-xs shrink-0">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
          <input
            type="text"
            aria-label="Buscar presupuestos"
            placeholder="Buscar por número, cliente o proyecto…"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="t-input t-input-search w-full"
          />
        </div>

        <div className="fc-chips-scroll flex flex-wrap items-center gap-1.5 min-w-0">
          {STATUS_CHIPS.map((chip) => {
            const active = statusFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onStatusFilterChange(chip.id)}
                className={`t-chip ${active ? "t-chip-active" : ""}`}
              >
                <span>{chip.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
                    active
                      ? "bg-white/15 text-current"
                      : "bg-(--t-card-3) text-(--t-muted)"
                  }`}
                >
                  {counts[chip.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredQuotes.length === 0 ? (
        <div
          data-card
          className="t-card rounded-[22px] p-12 text-center space-y-3"
        >
          <TbFileInvoice className="mx-auto text-(--t-faint) size-10" />
          <p className="text-[14px] text-(--t-muted)">
            {totalQuotesCount === 0
              ? "Todavía no creaste ningún presupuesto."
              : "No hay presupuestos que coincidan con tu búsqueda."}
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="t-btn-primary inline-flex"
          >
            <FiPlus className="size-4" />
            Crear primer presupuesto
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filteredQuotes.map((q) => (
              <div
                key={q.id}
                data-card
                className="t-card rounded-[22px] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-(--t-text)">
                      {q.quoteNumber}
                    </p>
                    <p className="text-[13px] font-medium text-(--t-text) truncate">
                      {q.customerName}
                    </p>
                    {q.title && (
                      <p className="text-[12px] text-(--t-muted) truncate">
                        {q.title}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[15px] font-semibold text-(--t-text) tabular-nums">
                      {formatCurrency(getQuoteTotal(q))}
                    </p>
                    <span
                      className={`t-pill t-pill-dot mt-1 ${QUOTE_STATUS_PILLS[q.status]}`}
                    >
                      {QUOTE_STATUS_LABELS[q.status]}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-(--t-line)">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreview(q)}
                      className="t-btn-sm"
                    >
                      <FiEye className="size-3.5" />
                      Ver
                    </button>
                    <a
                      href={buildQuoteWhatsAppUrl(
                        q,
                        quoteSendTemplate,
                        companyInfo.brandName,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t-btn-sm text-(--t-good)"
                    >
                      <FiMessageCircle className="size-3.5" />
                      WhatsApp
                    </a>
                    {q.status === "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => onConvert(q)}
                        className="t-btn-sm text-(--t-primary-ink)"
                      >
                        <FiShoppingBag className="size-3.5" />
                        Orden
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(q)}
                      className="rounded-lg flex items-center justify-center text-(--t-muted) size-8 hover:bg-(--t-card-2)"
                      aria-label={`Editar ${q.quoteNumber}`}
                    >
                      <FiEdit className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(q.id)}
                      className="rounded-lg flex items-center justify-center text-(--t-bad) size-8 hover:bg-(--t-bad-soft)"
                      aria-label={`Eliminar ${q.quoteNumber}`}
                    >
                      <FiTrash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <QuotesListTable
            quotes={filteredQuotes}
            companyInfo={companyInfo}
            quoteSendTemplate={quoteSendTemplate}
            onPreview={onPreview}
            onEdit={onEdit}
            onConvert={onConvert}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            onStatusChange={onStatusChange}
          />
        </>
      )}
    </div>
  );
}
