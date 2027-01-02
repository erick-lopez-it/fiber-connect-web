"use client";

import { useEffect, useId, useState } from "react";
import { FiAlertTriangle, FiEye, FiEyeOff, FiLock, FiX } from "react-icons/fi";
import type { User, UserRole } from "@/features/users/users.types";
import ModalDialog from "@/shared/ui/modal-dialog";
import { isValidEmail } from "@/shared/utils/form-validation";

export interface UserFormValues {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UserFormModalProps {
  isOpen: boolean;
  suspended: boolean;
  editingUser: User | null;
  editingOtherSuperAdmin: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: UserFormValues) => Promise<void> | void;
}

const EMPTY_FORM: UserFormValues = {
  name: "",
  email: "",
  password: "",
  role: "ADMIN",
};

type FormErrors = Partial<Record<"name" | "email" | "password", string>>;

export function UserFormModal({
  isOpen,
  suspended,
  editingUser,
  editingOtherSuperAdmin,
  isSubmitting,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const titleId = useId();
  const [formData, setFormData] = useState<UserFormValues>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormData(
      editingUser
        ? {
            name: editingUser.name || "",
            email: editingUser.email,
            password: "",
            role: editingUser.role,
          }
        : EMPTY_FORM,
    );
    setFormErrors({});
    setShowPassword(false);
    setEditingPassword(false);
  }, [isOpen, editingUser]);

  const setTextField = (field: keyof FormErrors, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: FormErrors = {};
    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      next.name = "Este campo es obligatorio";
    } else if (trimmedName.length < 2) {
      next.name = "Ingresá al menos 2 caracteres";
    }
    if (!formData.email.trim()) next.email = "Este campo es obligatorio";
    else if (!isValidEmail(formData.email))
      next.email = "Ingresá un email válido";
    if (!editingUser || editingPassword) {
      if (!formData.password) {
        next.password = "Este campo es obligatorio";
      } else if (formData.password.length < 8) {
        next.password = "Debe tener al menos 8 caracteres";
      }
    }
    setFormErrors(next);
    if (Object.keys(next).length > 0) return;
    await onSubmit(formData);
  };

  return (
    <ModalDialog
      isOpen={isOpen && !suspended}
      onClose={() => !isSubmitting && onClose()}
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
            {editingUser ? "Editar usuario" : "Nuevo usuario"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="t-ibtn"
            aria-label="Cerrar"
          >
            <FiX className="size-4" />
          </button>
        </div>

        {editingOtherSuperAdmin && editingUser && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-(--t-warn)/40 bg-(--t-warn-soft) p-3 text-[12.5px] text-(--t-text)"
          >
            <FiAlertTriangle
              className="mt-0.5 size-4 shrink-0 text-(--t-warn)"
              aria-hidden="true"
            />
            <p className="leading-snug">
              Estás editando otra cuenta{" "}
              <strong className="font-semibold">SUPER_ADMIN</strong> (
              {editingUser.email}).{" "}
              {formData.password
                ? "Al guardar se sobrescribirá su contraseña y deberás confirmar escribiendo su email."
                : "Se solicitará confirmación escribiendo su email antes de aplicar cambios."}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="user-name" className="t-field-label">
              Nombre
            </label>
            <input
              id="user-name"
              type="text"
              autoComplete="name"
              required
              value={formData.name}
              onChange={(e) => setTextField("name", e.target.value)}
              aria-invalid={Boolean(formErrors.name)}
              className="t-input w-full"
            />
            {formErrors.name && (
              <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
                {formErrors.name}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="user-email" className="t-field-label">
              Email
            </label>
            <input
              id="user-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={formData.email}
              readOnly={Boolean(editingUser)}
              disabled={Boolean(editingUser)}
              onChange={(e) =>
                !editingUser && setTextField("email", e.target.value)
              }
              aria-invalid={Boolean(formErrors.email)}
              className={`t-input w-full ${editingUser ? "opacity-60 cursor-not-allowed" : ""}`}
            />
            {formErrors.email && (
              <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
                {formErrors.email}
              </span>
            )}
          </div>

          {editingUser ? (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-(--t-text)">
                  Contraseña
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPassword((prev) => {
                      if (prev) {
                        setFormData((f) => ({ ...f, password: "" }));
                        setFormErrors((err) => ({
                          ...err,
                          password: undefined,
                        }));
                        setShowPassword(false);
                      }
                      return !prev;
                    });
                  }}
                  className="t-btn-sm"
                >
                  <FiLock className="size-3.5" aria-hidden="true" />
                  {editingPassword ? "Cancelar" : "Cambiar contraseña"}
                </button>
              </div>

              {editingPassword && (
                <div>
                  <label htmlFor="user-password" className="t-field-label">
                    Nueva contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="user-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={8}
                      aria-describedby="user-password-hint"
                      value={formData.password}
                      onChange={(e) => setTextField("password", e.target.value)}
                      aria-invalid={Boolean(formErrors.password)}
                      className="t-input w-full pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[10px] text-(--t-muted) hover:text-(--t-text) p-1"
                      aria-label="Mostrar u ocultar contraseña"
                    >
                      {showPassword ? (
                        <FiEyeOff className="size-4" />
                      ) : (
                        <FiEye className="size-4" />
                      )}
                    </button>
                  </div>
                  <p id="user-password-hint" className="t-field-help">
                    Mínimo 8 caracteres.
                  </p>
                  {formErrors.password && (
                    <span
                      role="alert"
                      className="text-(--t-bad) text-xs mt-1 block"
                    >
                      {formErrors.password}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="user-password" className="t-field-label">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="user-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  aria-describedby="user-password-hint"
                  value={formData.password}
                  onChange={(e) => setTextField("password", e.target.value)}
                  aria-invalid={Boolean(formErrors.password)}
                  className="t-input w-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[10px] text-(--t-muted) hover:text-(--t-text) p-1"
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {showPassword ? (
                    <FiEyeOff className="size-4" />
                  ) : (
                    <FiEye className="size-4" />
                  )}
                </button>
              </div>
              <p id="user-password-hint" className="t-field-help">
                Mínimo 8 caracteres.
              </p>
              {formErrors.password && (
                <span
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {formErrors.password}
                </span>
              )}
            </div>
          )}

          {!editingUser && (
            <div>
              <label htmlFor="user-role" className="t-field-label">
                Rol
              </label>
              <select
                id="user-role"
                value={formData.role}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    role: e.target.value as UserRole,
                  }))
                }
                className="t-select custom-select w-full"
                required
              >
                <option value="ADMIN">Administrador</option>
                <option value="SUPER_ADMIN">Super administrador</option>
              </select>
            </div>
          )}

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
                ? "Guardando…"
                : editingUser
                  ? "Guardar cambios"
                  : "Crear usuario"}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
