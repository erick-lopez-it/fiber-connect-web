"use client";

import {
  FiCopy,
  FiEdit,
  FiMessageCircle,
  FiPrinter,
  FiShoppingBag,
  FiX,
} from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import type { Quote } from "../quotes.types";
import QuoteDocument, {
  buildQuoteWhatsAppUrl,
  type CompanyPrintInfo,
  printQuoteDocument,
} from "./quote-document";

interface QuotePreviewDrawerProps {
  quote: Quote | null;
  companyInfo: CompanyPrintInfo;
  quoteSendTemplate?: string;
  onClose: () => void;
  onConvert: (quote: Quote) => void;
  onEdit: (quote: Quote) => void;
  onDuplicate: (quote: Quote) => void;
}

export default function QuotePreviewDrawer({
  quote,
  companyInfo,
  quoteSendTemplate,
  onClose,
  onConvert,
  onEdit,
  onDuplicate,
}: QuotePreviewDrawerProps) {
  return (
    <ModalDialog
      isOpen={Boolean(quote)}
      onClose={onClose}
      variant="drawer"
      ariaLabel={quote ? `Presupuesto ${quote.quoteNumber}` : undefined}
    >
      {quote && (
        <aside className="t-drawer">
          <div className="flex items-center justify-between px-6 py-4 border-b border-(--t-line)">
            <div>
              <h2 className="text-[17px] font-semibold text-(--t-text)">
                {quote.quoteNumber}
              </h2>
              <p className="text-[12px] text-(--t-muted)">
                {quote.customerName}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="t-ibtn"
              aria-label="Cerrar"
            >
              <FiX className="size-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            <QuoteDocument quote={quote} company={companyInfo} />
          </div>

          <div className="p-4 border-t border-(--t-line) grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => printQuoteDocument(quote, companyInfo)}
              className="t-btn-primary"
            >
              <FiPrinter className="size-4" />
              Imprimir / PDF
            </button>
            <a
              href={buildQuoteWhatsAppUrl(
                quote,
                quoteSendTemplate,
                companyInfo.brandName,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="t-btn text-(--t-good)"
            >
              <FiMessageCircle className="size-4" />
              WhatsApp
            </a>
            {quote.status === "APPROVED" && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConvert(quote);
                }}
                className="t-btn col-span-2 text-(--t-primary-ink)"
              >
                <FiShoppingBag className="size-4" />
                Convertir en orden de productos
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(quote);
              }}
              className="t-btn"
            >
              <FiEdit className="size-4" />
              Editar
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onDuplicate(quote);
              }}
              className="t-btn"
            >
              <FiCopy className="size-4" />
              Duplicar
            </button>
          </div>
        </aside>
      )}
    </ModalDialog>
  );
}
