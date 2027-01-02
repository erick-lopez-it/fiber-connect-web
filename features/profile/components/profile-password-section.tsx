"use client";

import { type FormEvent, useState } from "react";
import { FiCheck, FiEye, FiEyeOff, FiLock } from "react-icons/fi";
import type { PasswordFormData } from "../profile.types";
import { ProfileFormInput } from "./profile-form-input";

interface PasswordFieldErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
  verificationCode?: string;
}

function getPasswordStrength(pw: string) {
  if (!pw) return { label: "", pct: 0, toneClass: "bg-(--t-well)" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: "Débil", pct: 25, toneClass: "bg-(--t-bad)" };
  if (score === 2)
    return { label: "Media", pct: 55, toneClass: "bg-(--t-warn)" };
  if (score === 3)
    return { label: "Buena", pct: 80, toneClass: "bg-(--t-cobalt)" };
  return { label: "Fuerte", pct: 100, toneClass: "bg-(--t-good)" };
}

function PasswordToggleButton({
  shown,
  label,
  onToggle,
}: {
  shown: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="text-(--t-muted) hover:text-(--t-text) p-1"
      aria-label={label}
    >
      {shown ? <FiEyeOff className="size-4" /> : <FiEye className="size-4" />}
    </button>
  );
}

interface ProfilePasswordSectionProps {
  email: string;
  passwordData: PasswordFormData;
  showPasswordForm: boolean;
  passwordChangeRequested: boolean;
  isChangingPassword: boolean;
  onTogglePasswordForm: () => void;
  onUpdatePasswordData: (patch: Partial<PasswordFormData>) => void;
  onValidSubmit: (e: FormEvent) => Promise<void>;
}

export function ProfilePasswordSection({
  email,
  passwordData,
  showPasswordForm,
  passwordChangeRequested,
  isChangingPassword,
  onTogglePasswordForm,
  onUpdatePasswordData,
  onValidSubmit,
}: ProfilePasswordSectionProps) {
  const [errors, setErrors] = useState<PasswordFieldErrors>({});
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const pwStrength = getPasswordStrength(passwordData.newPassword);
  const clearError = (field: keyof PasswordFieldErrors) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }));

  const validateFields = (): boolean => {
    const next: PasswordFieldErrors = {};
    if (!passwordData.currentPassword) {
      next.currentPassword = "Este campo es obligatorio";
    }
    if (!passwordChangeRequested) {
      if (!passwordData.newPassword) {
        next.newPassword = "Este campo es obligatorio";
      } else if (passwordData.newPassword.length < 8) {
        next.newPassword = "Debe tener al menos 8 caracteres";
      }
      if (!passwordData.confirmPassword) {
        next.confirmPassword = "Este campo es obligatorio";
      } else if (passwordData.newPassword !== passwordData.confirmPassword) {
        next.confirmPassword = "Las contraseñas no coinciden";
      }
    } else if (!passwordData.verificationCode) {
      next.verificationCode = "Este campo es obligatorio";
    } else if (!/^\d{6}$/.test(passwordData.verificationCode)) {
      next.verificationCode = "Ingresá el código completo";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateFields()) return;
    await onValidSubmit(e);
  };

  const currentPwAddon = (
    <PasswordToggleButton
      shown={showCurrentPw}
      label="Mostrar u ocultar contraseña actual"
      onToggle={() => setShowCurrentPw((v) => !v)}
    />
  );

  return (
    <section
      data-card
      className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-4"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiLock className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
              Contraseña
            </h2>
            <p className="text-[12.5px] text-(--t-muted)">
              Verificación en dos pasos por correo
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrors({});
            onTogglePasswordForm();
          }}
          className="t-btn-sm shrink-0"
        >
          <FiLock className="size-3.5" />
          {showPasswordForm ? "Cancelar" : "Cambiar"}
        </button>
      </div>

      {!showPasswordForm && (
        <div className="rounded-[14px] bg-(--t-card-2) px-3.5 py-3 text-[12.5px] text-(--t-muted) space-y-1">
          <p className="font-medium text-(--t-text)">
            Acceso protegido por código de verificación
          </p>
          <p>
            Al solicitar el cambio enviaremos un código de 6 dígitos a{" "}
            <span className="font-medium text-(--t-text) break-all">
              {email}
            </span>
            .
          </p>
        </div>
      )}

      {showPasswordForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 pt-1"
          noValidate
        >
          {!passwordChangeRequested ? (
            <>
              <ProfileFormInput
                id="current-password"
                label="Contraseña actual"
                type={showCurrentPw ? "text" : "password"}
                value={passwordData.currentPassword}
                onChange={(value) => {
                  onUpdatePasswordData({ currentPassword: value });
                  if (errors.currentPassword) clearError("currentPassword");
                }}
                error={errors.currentPassword}
                autoComplete="current-password"
                rightAddon={currentPwAddon}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ProfileFormInput
                  id="new-password"
                  label="Nueva contraseña"
                  type={showNewPw ? "text" : "password"}
                  value={passwordData.newPassword}
                  onChange={(value) => {
                    onUpdatePasswordData({ newPassword: value });
                    if (errors.newPassword) clearError("newPassword");
                  }}
                  hint="Mínimo 8 caracteres."
                  error={errors.newPassword}
                  minLength={8}
                  autoComplete="new-password"
                  rightAddon={
                    <PasswordToggleButton
                      shown={showNewPw}
                      label="Mostrar u ocultar contraseña"
                      onToggle={() => setShowNewPw((v) => !v)}
                    />
                  }
                />
                <ProfileFormInput
                  id="confirm-password"
                  label="Confirmar contraseña"
                  type={showConfirmPw ? "text" : "password"}
                  value={passwordData.confirmPassword}
                  onChange={(value) => {
                    onUpdatePasswordData({ confirmPassword: value });
                    if (errors.confirmPassword) clearError("confirmPassword");
                  }}
                  error={errors.confirmPassword}
                  minLength={8}
                  autoComplete="new-password"
                  rightAddon={
                    <PasswordToggleButton
                      shown={showConfirmPw}
                      label="Mostrar u ocultar confirmación"
                      onToggle={() => setShowConfirmPw((v) => !v)}
                    />
                  }
                />
              </div>

              {passwordData.newPassword && (
                <div className="space-y-2.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-(--t-muted)">Seguridad</span>
                      <span className="font-semibold text-(--t-text)">
                        {pwStrength.label}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-(--t-well) overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${pwStrength.toneClass}`}
                        style={{ width: `${pwStrength.pct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      {
                        label: "8+ caracteres",
                        ok: passwordData.newPassword.length >= 8,
                      },
                      {
                        label: "Mayús. y minús.",
                        ok:
                          /[A-Z]/.test(passwordData.newPassword) &&
                          /[a-z]/.test(passwordData.newPassword),
                      },
                      {
                        label: "Número o símbolo",
                        ok:
                          /\d/.test(passwordData.newPassword) ||
                          /[^A-Za-z0-9]/.test(passwordData.newPassword),
                      },
                    ].map((rule) => (
                      <span
                        key={rule.label}
                        className={`t-pill text-[11px] h-6 px-2.5 ${
                          rule.ok ? "t-pill-good" : "t-pill-neutral"
                        }`}
                      >
                        {rule.ok && <FiCheck className="size-3" />}
                        {rule.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-[12.5px] text-(--t-muted)">
                Ingresá el código que enviamos a{" "}
                <strong className="font-semibold text-(--t-text) break-all">
                  {email}
                </strong>
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ProfileFormInput
                  id="password-verification-code"
                  label="Código de verificación"
                  value={passwordData.verificationCode}
                  onChange={(value) => {
                    onUpdatePasswordData({
                      verificationCode: value.replace(/\D/g, ""),
                    });
                    if (errors.verificationCode) clearError("verificationCode");
                  }}
                  error={errors.verificationCode}
                  minLength={6}
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
                <ProfileFormInput
                  id="current-password"
                  label="Contraseña actual"
                  type={showCurrentPw ? "text" : "password"}
                  value={passwordData.currentPassword}
                  onChange={(value) => {
                    onUpdatePasswordData({ currentPassword: value });
                    if (errors.currentPassword) clearError("currentPassword");
                  }}
                  error={errors.currentPassword}
                  autoComplete="current-password"
                  rightAddon={currentPwAddon}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isChangingPassword}
              className="t-btn-primary"
            >
              <FiLock className="size-4" />
              {isChangingPassword
                ? "Procesando…"
                : passwordChangeRequested
                  ? "Confirmar cambio"
                  : "Solicitar código"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
