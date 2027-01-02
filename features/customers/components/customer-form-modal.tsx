"use client";

import { useEffect, useId, useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { isValidCellphone, isValidEmail } from "@/shared/utils/form-validation";
import type { CustomerSummary } from "../customers.utils";
import type {
  BackendCustomerDto,
  CustomerMutationInput,
} from "../hooks/use-customers";

interface CustomerFormModalProps {
  isOpen: boolean;
  customer: CustomerSummary | null;
  onClose: () => void;
  onSubmit: (input: CustomerMutationInput) => Promise<void>;
  onLookupByPhone?: (phone: string) => Promise<BackendCustomerDto | null>;
}

export function CustomerFormModal({
  isOpen,
  customer,
  onClose,
  onSubmit,
  onLookupByPhone,
}: CustomerFormModalProps) {
  const titleId = useId();
  const isEditing = Boolean(customer?.id);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupHint, setLookupHint] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(customer?.name ?? "");
    setPhone(customer?.phone ?? "");
    setEmail(customer?.email ?? "");
    setAddress(customer?.address ?? "");
    setNotes(customer?.notes ?? "");
    setFormError(null);
    setLookupHint(null);
  }, [isOpen, customer]);

  const handleLookupPhone = async () => {
    if (!onLookupByPhone || !phone.trim()) return;
    setLookingUp(true);
    setLookupHint(null);
    try {
      const found = await onLookupByPhone(phone.trim());
      if (found) {
        setLookupHint(
          `Ya existe un cliente con este teléfono: ${found.name}${found.email ? ` (${found.email})` : ""}.`,
        );
      } else {
        setLookupHint("Teléfono disponible, no se encontró un cliente previo.");
      }
    } catch (err) {
      setLookupHint(
        getErrorMessage(
          err,
          "No se pudo consultar el teléfono en este momento",
        ),
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();
    const trimmedAddress = address.trim();
    const trimmedNotes = notes.trim();

    if (trimmedName.length < 2) {
      setFormError("Ingresá un nombre válido (al menos 2 caracteres).");
      return;
    }
    if (!isValidCellphone(trimmedPhone)) {
      setFormError("Ingresá un teléfono válido (al menos 7 dígitos).");
      return;
    }
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      setFormError("Ingresá un correo electrónico válido.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const payload: CustomerMutationInput = {
        name: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail || (isEditing ? null : undefined),
        address: trimmedAddress || (isEditing ? null : undefined),
        notes: trimmedNotes || (isEditing ? null : undefined),
        ...(customer?.customFields
          ? { customFields: customer.customFields }
          : {}),
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setFormError(getErrorMessage(err, "No se pudo guardar el cliente"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      dismissible={!submitting}
      ariaLabelledBy={titleId}
      className="w-full max-w-lg"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl bg-(--t-raised) text-(--t-text) shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-(--t-line)">
          <h2 id={titleId} className="text-[16.5px] font-semibold">
            {isEditing ? "Editar cliente" : "Nuevo cliente"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="t-ibtn"
            aria-label="Cerrar"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-(--t-bad)/30 bg-(--t-bad-soft) px-3.5 py-2.5 text-[12.5px] text-(--t-bad)"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="customer-name" className="t-field-label">
              Nombre y apellido
            </label>
            <input
              id="customer-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="t-input w-full"
            />
          </div>

          <div>
            <label htmlFor="customer-phone" className="t-field-label">
              Teléfono / WhatsApp
            </label>
            <div className="flex items-center gap-2">
              <input
                id="customer-phone"
                type="tel"
                inputMode="tel"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (lookupHint) setLookupHint(null);
                }}
                className="t-input flex-1"
              />
              {!isEditing && onLookupByPhone && (
                <button
                  type="button"
                  disabled={lookingUp || phone.trim().length < 6}
                  onClick={() => void handleLookupPhone()}
                  className="t-btn-sm shrink-0 disabled:opacity-50"
                  title="Verificar si ya existe este teléfono"
                >
                  <FiSearch className="size-3.5" />
                  {lookingUp ? "Buscando…" : "Verificar"}
                </button>
              )}
            </div>
            {lookupHint && <p className="t-field-help">{lookupHint}</p>}
          </div>

          <div>
            <label htmlFor="customer-email" className="t-field-label">
              <span>Email</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="customer-email"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="t-input w-full"
            />
          </div>

          <div>
            <label htmlFor="customer-address" className="t-field-label">
              <span>Dirección</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="customer-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="t-input w-full"
            />
          </div>

          <div>
            <label htmlFor="customer-notes" className="t-field-label">
              <span>Notas internas</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <textarea
              id="customer-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="t-textarea w-full resize-none"
            />
          </div>
        </div>

        <div className="t-modal-footer-bar">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="t-btn"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="t-btn-primary disabled:opacity-50"
          >
            {submitting
              ? "Guardando…"
              : isEditing
                ? "Guardar cambios"
                : "Crear cliente"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
