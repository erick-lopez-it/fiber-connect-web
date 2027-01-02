"use client";

import type { QuoteDraft } from "../quotes.types";

interface QuoteConditionsCardProps {
  editingId: string | null;
  draft: QuoteDraft;
  quoteErrors: Record<string, string>;
  onUpdateField: <K extends keyof QuoteDraft>(
    field: K,
    value: QuoteDraft[K],
  ) => void;
  onCancel: () => void;
}

export default function QuoteConditionsCard({
  editingId,
  draft,
  quoteErrors,
  onUpdateField,
  onCancel,
}: QuoteConditionsCardProps) {
  return (
    <div data-card className="t-card p-6 space-y-4">
      <h2 className="text-[16px] font-semibold text-(--t-text)">
        Condiciones e impuestos
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="q-valid" className="t-field-label">
            Válido hasta
          </label>
          <input
            id="q-valid"
            type="date"
            value={draft.validUntil}
            onChange={(e) => onUpdateField("validUntil", e.target.value)}
            aria-invalid={Boolean(quoteErrors.validUntil)}
            className="t-input w-full"
          />
          {quoteErrors.validUntil && (
            <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
              {quoteErrors.validUntil}
            </span>
          )}
        </div>

        <div>
          <label htmlFor="q-discount" className="t-field-label">
            <span>Descuento</span>
            <span className="t-field-optional">Opcional</span>
          </label>
          <div className="t-input-group">
            <input
              id="q-discount"
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={draft.discountPercent}
              onChange={(e) => {
                const val = Number.parseFloat(e.target.value || "0");
                onUpdateField("discountPercent", Number.isNaN(val) ? 0 : val);
              }}
              aria-invalid={Boolean(quoteErrors.discountPercent)}
              className="t-input-group-field"
            />
            <span className="t-input-affix-end" aria-hidden="true">
              %
            </span>
          </div>
          {quoteErrors.discountPercent && (
            <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
              {quoteErrors.discountPercent}
            </span>
          )}
        </div>

        <div>
          <label htmlFor="q-tax" className="t-field-label">
            IVA (%)
          </label>
          <select
            id="q-tax"
            value={draft.taxPercent}
            onChange={(e) =>
              onUpdateField("taxPercent", Number.parseFloat(e.target.value))
            }
            className="t-select custom-select w-full"
          >
            <option value={0}>Sin IVA (0%)</option>
            <option value={10.5}>10.5%</option>
            <option value={21}>21%</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="q-terms" className="t-field-label">
            <span>Condiciones de pago</span>
            <span className="t-field-optional">Opcional</span>
          </label>
          <input
            id="q-terms"
            type="text"
            value={draft.paymentTerms}
            onChange={(e) => onUpdateField("paymentTerms", e.target.value)}
            className="t-input w-full"
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="q-notes" className="t-field-label">
            <span>Notas adicionales</span>
            <span className="t-field-optional">Opcional</span>
          </label>
          <textarea
            id="q-notes"
            rows={2}
            value={draft.notes}
            onChange={(e) => onUpdateField("notes", e.target.value)}
            className="t-textarea w-full"
          />
        </div>
      </div>

      <div className="t-modal-footer">
        <button type="button" onClick={onCancel} className="t-btn">
          Cancelar
        </button>
        <button type="submit" className="t-btn-primary">
          {editingId ? "Guardar cambios" : "Guardar presupuesto"}
        </button>
      </div>
    </div>
  );
}
