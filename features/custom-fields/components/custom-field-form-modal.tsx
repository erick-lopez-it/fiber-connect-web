"use client";

import { useId, useState } from "react";
import { FiSliders, FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  buildCustomFieldOptions,
  CUSTOM_FIELD_TYPES,
  type CustomFieldCreatePayload,
  type CustomFieldDefinition,
  type CustomFieldType,
  slugifyFieldKey,
  validateCustomFieldDraft,
} from "../custom-fields.types";
import CustomFieldOptionsFields from "./custom-field-options-fields";

interface CustomFieldFormModalProps {
  field: CustomFieldDefinition | null;
  entityLabel: string;
  onClose: () => void;
  onSubmit: (payload: CustomFieldCreatePayload) => Promise<void>;
  onError: (message: string) => void;
}

export default function CustomFieldFormModal({
  field,
  entityLabel,
  onClose,
  onSubmit,
  onError,
}: CustomFieldFormModalProps) {
  const titleId = useId();
  const isEditing = Boolean(field);

  const [label, setLabel] = useState(field?.label ?? "");
  const [key, setKey] = useState(field?.key ?? "");
  const [keyTouched, setKeyTouched] = useState(isEditing);
  const [type, setType] = useState<CustomFieldType>(field?.type ?? "text");
  const [description, setDescription] = useState(field?.description ?? "");
  const [sortOrder, setSortOrder] = useState(String(field?.sortOrder ?? 0));
  const [required, setRequired] = useState(field?.required ?? false);
  const [isPublic, setIsPublic] = useState(field?.isPublic ?? false);
  const [enumValues, setEnumValues] = useState(
    field?.options?.values?.join("\n") ?? "",
  );
  const [minVal, setMinVal] = useState(
    field?.options?.min !== undefined ? String(field.options.min) : "",
  );
  const [maxVal, setMaxVal] = useState(
    field?.options?.max !== undefined ? String(field.options.max) : "",
  );
  const [maxLength, setMaxLength] = useState(
    field?.options?.maxLength !== undefined
      ? String(field.options.maxLength)
      : "",
  );
  const [defaultValue, setDefaultValue] = useState(
    field?.options?.defaultValue !== undefined
      ? String(field.options.defaultValue)
      : "",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validateCustomFieldDraft({
      label,
      key,
      type,
      enumValues,
      minVal,
      maxVal,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitting(true);
    try {
      const parsedOrder = Number(sortOrder);
      const options = buildCustomFieldOptions({
        type,
        enumValues,
        minVal,
        maxVal,
        maxLength,
        defaultValue,
      });
      await onSubmit({
        key: key.trim(),
        label: label.trim(),
        type,
        required,
        isPublic,
        sortOrder: Number.isFinite(parsedOrder) ? Math.round(parsedOrder) : 0,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(options ? { options } : {}),
      });
    } catch (err) {
      onError(getErrorMessage(err, "No se pudo guardar el campo"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen
      onClose={onClose}
      dismissible={!submitting}
      ariaLabelledBy={titleId}
      className="w-full max-w-lg"
    >
      <div className="modal-container relative p-5 sm:p-6 w-full max-h-[90vh] overflow-y-auto">
        <div className="t-chead justify-between gap-3 pb-4 mb-5 border-b border-(--t-line)">
          <div className="flex items-center gap-3 min-w-0">
            <span className="t-disc">
              <FiSliders className="size-4" />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] leading-tight text-(--t-text) truncate"
              >
                {isEditing
                  ? "Editar campo personalizado"
                  : "Nuevo campo personalizado"}
              </h2>
              <p className="text-[12.5px] text-(--t-muted) mt-0.5 truncate">
                Entidad: {entityLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="t-ibtn shrink-0"
            aria-label="Cerrar formulario"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="cf-label" className="t-field-label">
                Etiqueta
              </label>
              <input
                id="cf-label"
                type="text"
                value={label}
                onChange={(e) => {
                  setLabel(e.target.value);
                  if (!keyTouched && !isEditing)
                    setKey(slugifyFieldKey(e.target.value));
                  if (errors.label)
                    setErrors((prev) => ({ ...prev, label: "" }));
                }}
                className="t-input w-full"
              />
              {errors.label && (
                <span
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {errors.label}
                </span>
              )}
            </div>
            <div>
              <label htmlFor="cf-key" className="t-field-label">
                Clave técnica
              </label>
              <input
                id="cf-key"
                type="text"
                aria-describedby="cf-key-help"
                value={key}
                disabled={isEditing}
                onChange={(e) => {
                  setKeyTouched(true);
                  setKey(e.target.value);
                  if (errors.key) setErrors((prev) => ({ ...prev, key: "" }));
                }}
                className="t-input w-full font-mono text-[13px] disabled:opacity-60"
              />
              <p id="cf-key-help" className="t-field-help">
                Identificador único en minúsculas, sin espacios ni acentos.
              </p>
              {errors.key && (
                <span
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {errors.key}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cf-type" className="t-field-label">
                Tipo de dato
              </label>
              <select
                id="cf-type"
                value={type}
                onChange={(e) => setType(e.target.value as CustomFieldType)}
                className="t-select custom-select w-full"
              >
                {CUSTOM_FIELD_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cf-order" className="t-field-label">
                <span>Orden</span>
                <span className="t-field-optional">Opcional</span>
              </label>
              <input
                id="cf-order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="t-input w-full"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cf-desc" className="t-field-label">
              <span>Descripción / Ayuda</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="cf-desc"
              type="text"
              aria-describedby="cf-desc-help"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="t-input w-full"
            />
            <p id="cf-desc-help" className="t-field-help">
              Se muestra debajo del campo en los formularios.
            </p>
          </div>

          <CustomFieldOptionsFields
            type={type}
            enumValues={enumValues}
            minVal={minVal}
            maxVal={maxVal}
            maxLength={maxLength}
            defaultValue={defaultValue}
            errors={errors}
            onChangeEnumValues={setEnumValues}
            onChangeMinVal={setMinVal}
            onChangeMaxVal={setMaxVal}
            onChangeMaxLength={setMaxLength}
            onChangeDefaultValue={setDefaultValue}
            required={required}
            isPublic={isPublic}
            onToggleRequired={() => setRequired((v) => !v)}
            onTogglePublic={() => setIsPublic((v) => !v)}
          />

          <div className="t-modal-footer">
            <button type="button" onClick={onClose} className="t-btn">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="t-btn-primary disabled:opacity-50"
            >
              {submitting
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear campo"}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
