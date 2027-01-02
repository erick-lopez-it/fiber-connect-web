"use client";

import { type FormEvent, useState } from "react";
import {
  FiBriefcase,
  FiPhone,
  FiRotateCcw,
  FiSave,
  FiUser,
} from "react-icons/fi";
import { isValidCellphone } from "@/shared/utils/form-validation";
import type { UserProfileMeta } from "../hooks/use-user-profile-meta";
import { ProfileFormInput } from "./profile-form-input";

interface ProfileFieldErrors {
  name?: string;
  phone?: string;
}

interface ProfileDetailsFormProps {
  name: string;
  metaDraft: UserProfileMeta;
  isDirty: boolean;
  isSubmitting: boolean;
  onNameChange: (value: string) => void;
  onJobTitleChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onDiscard: () => void;
  onValidSubmit: (e: FormEvent) => Promise<void>;
}

export function ProfileDetailsForm({
  name,
  metaDraft,
  isDirty,
  isSubmitting,
  onNameChange,
  onJobTitleChange,
  onPhoneChange,
  onDiscard,
  onValidSubmit,
}: ProfileDetailsFormProps) {
  const [errors, setErrors] = useState<ProfileFieldErrors>({});

  const validateFields = (): boolean => {
    const next: ProfileFieldErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      next.name = "Este campo es obligatorio";
    } else if (trimmedName.length < 2) {
      next.name = "Debe tener al menos 2 caracteres";
    }

    const trimmedPhone = metaDraft.phone.trim();
    if (trimmedPhone && !isValidCellphone(trimmedPhone)) {
      next.phone = "Ingresá un número de celular válido";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;
    await onValidSubmit(e);
  };

  return (
    <section
      data-card
      className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-5"
    >
      <div className="t-chead">
        <span className="t-disc">
          <FiUser className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
            Información personal
          </h2>
          <p className="text-[12.5px] text-(--t-muted)">
            Nombre visible y datos de contacto
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4"
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ProfileFormInput
            id="profile-name"
            label="Nombre completo"
            icon={FiUser}
            value={name}
            onChange={(value) => {
              onNameChange(value);
              if (errors.name)
                setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            onBlur={validateFields}
            autoComplete="name"
            error={errors.name}
            className="sm:col-span-2"
          />
          <ProfileFormInput
            id="profile-job-title"
            label="Cargo o área"
            optional
            icon={FiBriefcase}
            value={metaDraft.jobTitle}
            onChange={onJobTitleChange}
          />
          <ProfileFormInput
            id="profile-phone"
            label="Celular"
            optional
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            icon={FiPhone}
            value={metaDraft.phone}
            onChange={(value) => {
              onPhoneChange(value);
              if (errors.phone) {
                setErrors((prev) => ({ ...prev, phone: undefined }));
              }
            }}
            onBlur={validateFields}
            error={errors.phone}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setErrors({});
              onDiscard();
            }}
            disabled={!isDirty || isSubmitting}
            className="t-btn"
          >
            <FiRotateCcw className="size-4" />
            Descartar
          </button>
          <button
            type="submit"
            disabled={!isDirty || isSubmitting}
            className="t-btn-primary"
          >
            <FiSave className="size-4" />
            {isSubmitting ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
    </section>
  );
}
