"use client";

import { type FormEvent, useState } from "react";
import { FiAlertCircle, FiEye, FiEyeOff, FiLock, FiMail } from "react-icons/fi";

interface LoginCredentialsStepProps {
  email: string;
  password: string;
  fieldErrors: { email?: string; password?: string };
  rememberMe: boolean;
  isSubmitting: boolean;
  resendMessage: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onFieldBlur: (field: "email" | "password") => void;
  onRememberMeChange: (checked: boolean) => void;
  onOpenForgot: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function LoginCredentialsStep({
  email,
  password,
  fieldErrors,
  rememberMe,
  isSubmitting,
  resendMessage,
  onEmailChange,
  onPasswordChange,
  onFieldBlur,
  onRememberMeChange,
  onOpenForgot,
  onSubmit,
}: LoginCredentialsStepProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  return (
    <form
      key="credentials-step"
      onSubmit={onSubmit}
      noValidate
      className="login-step-enter space-y-4"
    >
      <div>
        <label
          htmlFor="login-email"
          className="mb-1.5 block text-[12.5px] font-semibold text-(--a-text)"
        >
          Email
        </label>
        <div className="relative">
          <FiMail
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-(--a-muted)"
            aria-hidden="true"
          />
          <input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            onBlur={() => onFieldBlur("email")}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-err" : undefined}
            className="a-input w-full pl-10 pr-4"
          />
        </div>
        {fieldErrors.email && (
          <p
            id="login-email-err"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-(--a-bad)"
          >
            <FiAlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{fieldErrors.email}</span>
          </p>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="login-password"
            className="block text-[12.5px] font-semibold text-(--a-text)"
          >
            Contraseña
          </label>
          {capsLockOn && (
            <span className="text-[11px] font-semibold text-(--a-warn)">
              Bloq Mayús
            </span>
          )}
        </div>
        <div className="relative">
          <FiLock
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-(--a-muted)"
            aria-hidden="true"
          />
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
            onBlur={() => {
              setCapsLockOn(false);
              onFieldBlur("password");
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "login-password-err" : undefined
            }
            className="a-input w-full pl-10 pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
            }
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-(--a-muted) transition-colors hover:text-(--a-text) cursor-pointer"
          >
            {showPassword ? (
              <FiEyeOff className="size-4" aria-hidden="true" />
            ) : (
              <FiEye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {fieldErrors.password && (
          <p
            id="login-password-err"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-(--a-bad)"
          >
            <FiAlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{fieldErrors.password}</span>
          </p>
        )}
      </div>

      <div className="pt-0.5 flex items-center justify-between gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => onRememberMeChange(e.target.checked)}
            className="a-checkbox"
          />
          <span className="text-[13px] font-medium text-(--a-muted)">
            Recordarme
          </span>
        </label>
        <button
          type="button"
          onClick={onOpenForgot}
          className="text-[12.5px] font-semibold text-(--a-link) transition-colors hover:text-(--a-link-hover) hover:underline cursor-pointer"
        >
          ¿Olvidaste tu contraseña?
        </button>
      </div>

      {resendMessage && (
        <p
          role="status"
          className="text-center text-[12px] font-semibold text-(--a-good)"
        >
          {resendMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="a-btn-primary w-full mt-2"
      >
        {isSubmitting && (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current"
          />
        )}
        <span>{isSubmitting ? "Iniciando…" : "Iniciar sesión"}</span>
      </button>
    </form>
  );
}
