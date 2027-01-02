"use client";

import { useId, useState } from "react";
import { FiX } from "react-icons/fi";
import CustomFieldsEditor from "@/features/custom-fields/components/custom-fields-editor";
import { useEntityCustomFieldsForm } from "@/features/custom-fields/hooks/use-entity-custom-fields-form";
import type { Service } from "@/features/services/services.types";
import ModalDialog from "@/shared/ui/modal-dialog";
import { getErrorMessage } from "@/shared/utils/error-handler";

interface ServiceFormData {
  name: string;
  description: string;
  isActive: boolean;
}

interface ServiceFormModalProps {
  service: Service | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onSubmit: (data: {
    name: string;
    description: string;
    isActive: boolean;
    customFields?: Record<string, unknown>;
  }) => Promise<void>;
}

export default function ServiceFormModal({
  service,
  onClose,
  onSuccess,
  onError,
  onSubmit,
}: ServiceFormModalProps) {
  const titleId = useId();
  const isEditing = !!service;

  const [formData, setFormData] = useState<ServiceFormData>({
    name: service?.name || "",
    description: service?.description || "",
    isActive: service?.isActive ?? true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const cfForm = useEntityCustomFieldsForm("SERVICE", service);

  const validateField = (name: string, value: string): string => {
    const trimmed = value.trim();
    if (name === "name") {
      if (!trimmed) return "Este campo es obligatorio";
      if (trimmed.length < 3) return "Debe tener al menos 3 caracteres";
    }
    if (name === "description") {
      if (!trimmed) return "La descripción es obligatoria";
    }
    return "";
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    const nameError = validateField("name", formData.name);
    if (nameError) newErrors.name = nameError;
    const descriptionError = validateField("description", formData.description);
    if (descriptionError) newErrors.description = descriptionError;
    const cfErrors = cfForm.validate();
    setErrors(newErrors);
    return (
      Object.keys(newErrors).length === 0 && Object.keys(cfErrors).length === 0
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, description: true });
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const cfPayload = cfForm.buildPayload();
      await onSubmit({
        name: formData.name.trim(),
        description: formData.description.trim(),
        isActive: formData.isActive,
        ...(cfPayload ? { customFields: cfPayload } : {}),
      });
      onSuccess(
        isEditing
          ? "Servicio actualizado correctamente"
          : "Servicio creado correctamente",
      );
    } catch (err) {
      onError(getErrorMessage(err, "Error al guardar servicio"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen
      onClose={onClose}
      dismissible={!isSubmitting}
      ariaLabelledBy={titleId}
      className="w-full max-w-md"
    >
      <div className="modal-container relative p-6 w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2
            id={titleId}
            className="text-[20px] font-semibold tracking-[-0.015em] text-(--t-text)"
          >
            {isEditing ? "Editar servicio" : "Nuevo servicio"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[10px] flex items-center justify-center text-(--t-muted) transition-colors size-8 hover:text-(--t-text) hover:bg-(--t-card-2)"
            aria-label="Cerrar formulario de servicio"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="service-name" className="t-field-label">
              Nombre
            </label>
            <input
              id="service-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onBlur={handleBlur}
              required
              aria-required="true"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "service-name-error" : undefined}
              className="t-input w-full"
            />
            {errors.name && (
              <span
                id="service-name-error"
                role="alert"
                className="text-(--t-bad) text-xs mt-1 block"
              >
                {errors.name}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="service-desc" className="t-field-label">
              Descripción
            </label>
            <textarea
              id="service-desc"
              name="description"
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              required
              aria-required="true"
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? "service-desc-error" : undefined
              }
              className="t-textarea w-full resize-none"
              rows={4}
            />
            {errors.description && (
              <span
                id="service-desc-error"
                role="alert"
                className="text-(--t-bad) text-xs mt-1 block"
              >
                {errors.description}
              </span>
            )}
          </div>

          <CustomFieldsEditor
            entity="SERVICE"
            definitions={cfForm.definitions}
            values={cfForm.values}
            onChange={cfForm.updateValues}
            errors={cfForm.errors}
            compact
          />

          <div className="t-toggle-box">
            <label
              htmlFor="serviceIsActive"
              id="serviceIsActive-label"
              className="text-[13.5px] font-semibold text-(--t-text) cursor-pointer"
            >
              Servicio activo
            </label>
            <button
              type="button"
              id="serviceIsActive"
              role="switch"
              aria-labelledby="serviceIsActive-label"
              aria-checked={formData.isActive}
              data-checked={formData.isActive}
              onClick={() =>
                setFormData((prev) => ({ ...prev, isActive: !prev.isActive }))
              }
              className="t-switch"
            >
              <span className="t-switch-thumb" />
            </button>
          </div>

          <div className="t-modal-footer">
            <button type="button" onClick={onClose} className="t-btn">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="t-btn-primary disabled:opacity-50"
            >
              {isSubmitting
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear servicio"}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
