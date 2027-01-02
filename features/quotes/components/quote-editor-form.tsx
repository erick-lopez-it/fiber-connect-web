"use client";

import type { ReactNode } from "react";
import { FiMessageCircle, FiPrinter, FiUserCheck } from "react-icons/fi";
import CustomFieldsEditor from "@/features/custom-fields/components/custom-fields-editor";
import type { QuoteEditorState } from "../hooks/use-quote-editor";
import type {
  QuoteCatalogProduct,
  QuoteCatalogService,
  QuoteCustomerOption,
} from "../quotes.types";
import QuoteConditionsCard from "./quote-conditions-card";
import QuoteDocument, {
  buildQuoteWhatsAppUrl,
  type CompanyPrintInfo,
  printQuoteDocument,
} from "./quote-document";
import QuoteLineItemsEditor from "./quote-line-items-editor";

interface QuoteEditorFormProps {
  editor: QuoteEditorState;
  products: readonly QuoteCatalogProduct[];
  services: readonly QuoteCatalogService[];
  existingCustomers: readonly QuoteCustomerOption[];
  companyInfo: CompanyPrintInfo;
  quoteSendTemplate?: string;
}

function Field({
  id,
  label,
  optional = false,
  error,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  optional?: boolean;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="t-field-label">
        <span>{label}</span>
        {optional && <span className="t-field-optional">Opcional</span>}
      </label>
      {children}
      {error && (
        <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
          {error}
        </span>
      )}
    </div>
  );
}

export default function QuoteEditorForm({
  editor,
  products,
  services,
  existingCustomers,
  companyInfo,
  quoteSendTemplate,
}: QuoteEditorFormProps) {
  const { draft, quoteErrors, liveDraftAsQuote } = editor;

  return (
    <form
      onSubmit={(e) => void editor.handleSaveQuote(e)}
      noValidate
      className="grid grid-cols-1 gap-4 items-start xl:grid-cols-[minmax(0,1fr)_420px]"
    >
      <div className="space-y-4 min-w-0">
        <div data-card className="t-card rounded-[22px] p-4 sm:p-5 space-y-4">
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiUserCheck className="size-4" />
              </span>
              <h2 className="text-[15.5px] font-semibold text-(--t-text) truncate">
                Datos del cliente y proyecto
              </h2>
            </div>
            <span className="t-badge t-badge-accent shrink-0">
              {draft.quoteNumber}
            </span>
          </div>

          {existingCustomers.length > 0 && (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-(--t-card-2) px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-(--t-muted)">
                <FiUserCheck className="size-4 text-(--t-primary-ink)" />
                Cargar cliente existente
              </span>
              <select
                aria-label="Cargar cliente existente"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    editor.handleSelectExistingCustomer(e.target.value);
                    e.target.value = "";
                  }
                }}
                className="t-select custom-select h-9 text-[12.5px] sm:max-w-72"
              >
                <option value="">Seleccionar cliente…</option>
                {existingCustomers.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.name}
                    {c.phone ? ` · ${c.phone}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="q-title" label="Título / trabajo" optional>
              <input
                id="q-title"
                type="text"
                value={draft.title}
                onChange={(e) => editor.updateField("title", e.target.value)}
                className="t-input w-full"
              />
            </Field>

            <Field
              id="q-customer"
              label="Nombre del cliente"
              error={quoteErrors.customerName}
            >
              <input
                id="q-customer"
                type="text"
                value={draft.customerName}
                onChange={(e) =>
                  editor.updateField("customerName", e.target.value)
                }
                required
                aria-required="true"
                aria-invalid={Boolean(quoteErrors.customerName)}
                className="t-input w-full"
              />
            </Field>

            <Field
              id="q-phone"
              label="Celular"
              optional
              error={quoteErrors.customerPhone}
            >
              <input
                id="q-phone"
                type="tel"
                inputMode="tel"
                value={draft.customerPhone}
                onChange={(e) =>
                  editor.updateField("customerPhone", e.target.value)
                }
                aria-invalid={Boolean(quoteErrors.customerPhone)}
                className="t-input w-full"
              />
            </Field>

            <Field
              id="q-email"
              label="Email"
              optional
              error={quoteErrors.customerEmail}
            >
              <input
                id="q-email"
                type="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                value={draft.customerEmail}
                onChange={(e) =>
                  editor.updateField("customerEmail", e.target.value)
                }
                aria-invalid={Boolean(quoteErrors.customerEmail)}
                className="t-input w-full"
              />
            </Field>

            <Field
              id="q-address"
              label="Dirección de instalación / entrega"
              optional
              className="sm:col-span-2"
            >
              <input
                id="q-address"
                type="text"
                value={draft.customerAddress}
                onChange={(e) =>
                  editor.updateField("customerAddress", e.target.value)
                }
                className="t-input w-full"
              />
            </Field>
          </div>
        </div>

        {editor.customFieldDefs.length > 0 && (
          <div data-card className="t-card rounded-[22px] p-4 sm:p-5">
            <CustomFieldsEditor
              entity="QUOTE"
              definitions={editor.customFieldDefs}
              values={editor.customFields}
              onChange={editor.updateCustomFields}
              errors={editor.customFieldErrors}
            />
          </div>
        )}

        <QuoteLineItemsEditor
          items={draft.items}
          products={products}
          services={services}
          selectedProductId={editor.selectedProductId}
          onSelectProductId={editor.setSelectedProductId}
          selectedServiceId={editor.selectedServiceId}
          onSelectServiceId={editor.setSelectedServiceId}
          onAddProduct={editor.addProductItem}
          onAddService={editor.addServiceItem}
          onAddCustom={editor.addCustomItem}
          onUpdateItem={editor.updateItem}
          onRemoveItem={editor.removeItem}
          itemsError={quoteErrors.items}
          itemErrors={editor.itemErrors}
        />

        <QuoteConditionsCard
          editingId={editor.editingId}
          draft={draft}
          quoteErrors={quoteErrors}
          onUpdateField={editor.updateField}
          onCancel={editor.requestReturnToList}
        />
      </div>

      <aside className="space-y-3 xl:sticky xl:top-22">
        <QuoteDocument quote={liveDraftAsQuote} company={companyInfo} />
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => printQuoteDocument(liveDraftAsQuote, companyInfo)}
            disabled={draft.items.length === 0}
            className="t-btn disabled:opacity-50"
          >
            <FiPrinter className="size-4" />
            Imprimir / PDF
          </button>
          <a
            href={buildQuoteWhatsAppUrl(
              liveDraftAsQuote,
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
        </div>
      </aside>
    </form>
  );
}
