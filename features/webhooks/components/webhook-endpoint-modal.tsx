"use client";

import { useEffect, useId, useState } from "react";
import { FiCheck, FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  type CreateWebhookEndpointInput,
  filterValidWebhookEvents,
  isValidWebhookUrl,
  type UpdateWebhookEndpointInput,
  WEBHOOK_EVENT_LABELS,
  WEBHOOK_EVENT_TYPES,
  type WebhookEndpoint,
  type WebhookEventType,
} from "../webhooks.types";

interface WebhookEndpointModalProps {
  isOpen: boolean;
  endpoint: WebhookEndpoint | null;
  onClose: () => void;
  onCreate: (input: CreateWebhookEndpointInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateWebhookEndpointInput) => Promise<void>;
}

export function WebhookEndpointModal({
  isOpen,
  endpoint,
  onClose,
  onCreate,
  onUpdate,
}: WebhookEndpointModalProps) {
  const titleId = useId();
  const isEditing = Boolean(endpoint);
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [secret, setSecret] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [eventTypes, setEventTypes] = useState<WebhookEventType[]>([
    ...WEBHOOK_EVENT_TYPES,
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUrl(endpoint?.url ?? "");
    setDescription(endpoint?.description ?? "");
    setSecret("");
    setDisabled(Boolean(endpoint?.disabled));
    setEventTypes(filterValidWebhookEvents(endpoint?.eventTypes));
    setFormError(null);
  }, [isOpen, endpoint]);

  const toggleEvent = (ev: WebhookEventType) => {
    setEventTypes((prev) =>
      prev.includes(ev) ? prev.filter((item) => item !== ev) : [...prev, ev],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!isValidWebhookUrl(trimmedUrl)) {
      setFormError(
        "Ingresá una URL HTTPS válida con un host público (sin credenciales embebidas ni direcciones privadas).",
      );
      return;
    }
    if (eventTypes.length === 0) {
      setFormError("Seleccioná al menos un evento para suscribir.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const trimmedDesc = description.trim();
      if (endpoint) {
        await onUpdate(endpoint.id, {
          url: trimmedUrl,
          eventTypes,
          description: trimmedDesc || undefined,
          disabled,
        });
      } else {
        const trimmedSecret = secret.trim();
        await onCreate({
          url: trimmedUrl,
          eventTypes,
          ...(trimmedDesc ? { description: trimmedDesc } : {}),
          ...(trimmedSecret ? { secret: trimmedSecret } : {}),
        });
      }
      onClose();
    } catch (err) {
      setFormError(getErrorMessage(err, "No se pudo guardar el endpoint"));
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
      className="w-full max-w-xl"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl bg-(--t-raised) text-(--t-text) shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-(--t-line)">
          <h2 id={titleId} className="text-[16.5px] font-semibold">
            {isEditing ? "Editar endpoint" : "Nuevo endpoint de webhook"}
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
            <label htmlFor="wh-url" className="t-field-label">
              URL de destino
            </label>
            <input
              id="wh-url"
              type="url"
              required
              placeholder="https://"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="t-input w-full"
            />
          </div>

          <div>
            <label htmlFor="wh-description" className="t-field-label">
              <span>Descripción</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="wh-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="t-input w-full"
            />
          </div>

          {!isEditing && (
            <div>
              <label htmlFor="wh-secret" className="t-field-label">
                <span>Secreto de firma HMAC</span>
                <span className="t-field-optional">Opcional</span>
              </label>
              <input
                id="wh-secret"
                type="text"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                aria-describedby="wh-secret-help"
                className="t-input w-full font-mono text-[12.5px]"
              />
              <p id="wh-secret-help" className="t-field-help">
                Si lo dejás vacío, se autogenera en el servidor.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-(--t-muted)">
                Eventos suscriptos ({eventTypes.length}/
                {WEBHOOK_EVENT_TYPES.length})
              </span>
              <div className="flex items-center gap-2 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setEventTypes([...WEBHOOK_EVENT_TYPES])}
                  className="t-link"
                >
                  Todos
                </button>
                <span className="text-(--t-faint)">·</span>
                <button
                  type="button"
                  onClick={() => setEventTypes([])}
                  className="t-link"
                >
                  Ninguno
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {WEBHOOK_EVENT_TYPES.map((ev) => {
                const checked = eventTypes.includes(ev);
                return (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => toggleEvent(ev)}
                    aria-pressed={checked}
                    className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-left border transition-colors ${checked ? "border-(--t-primary) bg-(--t-primary-soft)" : "border-(--t-line) bg-(--t-card-2) hover:bg-(--t-card)"}`}
                  >
                    <span
                      className={`size-4 rounded-md flex items-center justify-center shrink-0 ${checked ? "bg-(--t-primary) text-(--t-on-primary)" : "border border-(--t-line) bg-(--t-card)"}`}
                    >
                      {checked && <FiCheck className="size-3" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-semibold text-(--t-text) truncate">
                        {WEBHOOK_EVENT_LABELS[ev]}
                      </span>
                      <span className="block text-[11px] font-mono text-(--t-muted) truncate">
                        {ev}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {isEditing && (
            <label className="t-toggle-box cursor-pointer">
              <span className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={disabled}
                  onChange={(e) => setDisabled(e.target.checked)}
                  className="size-4 accent-(--t-primary)"
                />
                <span className="text-[13px] text-(--t-text)">
                  Deshabilitar temporalmente este endpoint
                </span>
              </span>
            </label>
          )}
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
                : "Crear endpoint"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
