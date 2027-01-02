"use client";

import {
  type FormEvent,
  type MutableRefObject,
  useCallback,
  useEffect,
  useState,
} from "react";
import { FiArrowLeft } from "react-icons/fi";
import { authService } from "@/features/auth/services/auth.service";
import {
  type AuthFeedback,
  classifyAuthError,
  validateLoginField,
} from "./auth-form.utils";

interface LoginForgotStepProps {
  email: string;
  isSubmitting: boolean;
  retryRef: MutableRefObject<(() => Promise<void>) | null>;
  onEmailChange: (value: string) => void;
  onSubmittingChange: (submitting: boolean) => void;
  onAuthError: (err: AuthFeedback | null) => void;
  onEmailFieldError: (msg: string) => void;
  onResetCompleted: (message: string) => void;
  onBack: () => void;
}

export function LoginForgotStep({
  email,
  isSubmitting,
  retryRef,
  onEmailChange,
  onSubmittingChange,
  onAuthError,
  onEmailFieldError,
  onResetCompleted,
  onBack,
}: LoginForgotStepProps) {
  const [resetSent, setResetSent] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetSuccessMsg, setResetSuccessMsg] = useState("");

  const submitForgot = useCallback(async () => {
    const emailErr = validateLoginField("email", email);
    if (emailErr) {
      onEmailFieldError(emailErr);
      return;
    }
    onSubmittingChange(true);
    onAuthError(null);
    setResetSuccessMsg("");
    try {
      if (!resetSent) {
        await authService.forgotPassword(email.trim());
        setResetSent(true);
        setResetSuccessMsg(
          "Si el correo existe, te enviamos un código para restablecer tu contraseña.",
        );
      } else {
        if (resetCode.trim().length < 4 || resetNewPassword.length < 8) {
          onAuthError(
            classifyAuthError(
              "Ingresá el código recibido y una contraseña de al menos 8 caracteres",
            ),
          );
          return;
        }
        await authService.resetPassword(
          email.trim(),
          resetCode.trim(),
          resetNewPassword,
        );
        onResetCompleted("Contraseña restablecida. Ya podés iniciar sesión.");
      }
    } catch (err) {
      onAuthError(
        classifyAuthError(
          err instanceof Error
            ? err.message
            : "No se pudo procesar la recuperación",
        ),
      );
    } finally {
      onSubmittingChange(false);
    }
  }, [
    email,
    resetSent,
    resetCode,
    resetNewPassword,
    onEmailFieldError,
    onSubmittingChange,
    onAuthError,
    onResetCompleted,
  ]);

  useEffect(() => {
    retryRef.current = submitForgot;
    return () => {
      retryRef.current = null;
    };
  }, [retryRef, submitForgot]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitForgot();
  };

  return (
    <form
      key="forgot-step"
      onSubmit={handleSubmit}
      noValidate
      className="login-step-enter space-y-4"
    >
      <div>
        <label
          htmlFor="forgot-email"
          className="mb-1.5 block text-[12.5px] font-semibold text-(--a-text)"
        >
          Correo electrónico
        </label>
        <input
          id="forgot-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          className="a-input w-full px-4"
        />
      </div>

      {resetSent && (
        <>
          <div>
            <label
              htmlFor="forgot-code"
              className="mb-1.5 block text-[12.5px] font-semibold text-(--a-text)"
            >
              Código de recuperación
            </label>
            <input
              id="forgot-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoCorrect="off"
              maxLength={6}
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              className="a-input w-full px-4"
            />
          </div>
          <div>
            <label
              htmlFor="forgot-new-pw"
              className="mb-1.5 block text-[12.5px] font-semibold text-(--a-text)"
            >
              Nueva contraseña
            </label>
            <input
              id="forgot-new-pw"
              type="password"
              autoComplete="new-password"
              minLength={8}
              aria-describedby="forgot-new-pw-hint"
              value={resetNewPassword}
              onChange={(e) => setResetNewPassword(e.target.value)}
              className="a-input w-full px-4"
            />
            <p
              id="forgot-new-pw-hint"
              className="mt-1 text-[11.5px] text-(--a-muted)"
            >
              Mínimo 8 caracteres.
            </p>
          </div>
        </>
      )}

      {resetSuccessMsg && (
        <p role="status" className="text-[12px] font-semibold text-(--a-good)">
          {resetSuccessMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="a-btn-primary w-full"
      >
        {isSubmitting
          ? "Procesando…"
          : resetSent
            ? "Restablecer contraseña"
            : "Enviar código"}
      </button>

      <button type="button" onClick={onBack} className="a-btn-ghost -ml-2">
        <FiArrowLeft className="size-3.5" aria-hidden="true" />
        <span>Volver al inicio de sesión</span>
      </button>
    </form>
  );
}
