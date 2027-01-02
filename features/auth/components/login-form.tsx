"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { FiAlertCircle, FiWifiOff, FiX } from "react-icons/fi";
import { useAuth } from "@/features/auth/context/auth-provider";
import { LOGIN_RESEND_COOLDOWN_INTERVAL } from "@/shared/config/app.config";
import { useTheme } from "@/shared/hooks/use-theme";
import {
  type AuthFeedback,
  classifyAuthError,
  maskEmail,
  OTP_LENGTH,
  resolveNextPath,
  sanitizeOtpCode,
  validateLoginField,
} from "./auth-form.utils";
import { LoginCredentialsStep } from "./login-credentials-step";
import { LoginForgotStep } from "./login-forgot-step";
import { LoginOtpStep, type OtpControlsHandle } from "./login-otp-step";

function AuthBrandLogo({ size, cls }: { size: number; cls: string }) {
  return (
    <>
      <Image
        src="/logo.svg"
        alt="Fiber Connect"
        width={size}
        height={size}
        className={`${cls} object-contain dark:hidden`}
      />
      <Image
        src="/logo_dark.svg"
        alt="Fiber Connect"
        width={size}
        height={size}
        className={`hidden ${cls} object-contain dark:block`}
      />
    </>
  );
}

function LoginSearchParamsSync({
  onChange,
}: {
  onChange: (params: { nextPath: string; isSessionExpired: boolean }) => void;
}) {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const sessionParam = searchParams.get("session");

  useEffect(() => {
    onChange({
      nextPath: resolveNextPath(nextParam),
      isSessionExpired: sessionParam === "expired",
    });
  }, [nextParam, sessionParam, onChange]);

  return null;
}

export default function LoginForm() {
  const router = useRouter();
  const [routeParams, setRouteParams] = useState<{
    nextPath: string;
    isSessionExpired: boolean;
    ready: boolean;
  }>(() => ({
    nextPath: resolveNextPath(null),
    isSessionExpired: false,
    ready: false,
  }));
  const handleRouteParamsChange = useCallback(
    ({
      nextPath,
      isSessionExpired,
    }: {
      nextPath: string;
      isSessionExpired: boolean;
    }) => {
      setRouteParams((prev) =>
        prev.ready &&
        prev.nextPath === nextPath &&
        prev.isSessionExpired === isSessionExpired
          ? prev
          : { nextPath, isSessionExpired, ready: true },
      );
    },
    [],
  );
  const {
    nextPath,
    isSessionExpired,
    ready: areRouteParamsReady,
  } = routeParams;
  const { login, verifyOTP, resendOTP, isAuthenticated, isLoading } = useAuth();
  useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [authError, setAuthError] = useState<AuthFeedback | null>(null);
  const [showForgot, setShowForgot] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpShakeNonce, setOtpShakeNonce] = useState(0);
  const [otpResendNonce, setOtpResendNonce] = useState(0);
  const [otpVerified, setOtpVerified] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const otpControlsRef = useRef<OtpControlsHandle | null>(null);
  const isVerifyingRef = useRef(false);
  const lastAutoSubmittedRef = useRef<string | null>(null);
  const forgotRetryRef = useRef<(() => Promise<void>) | null>(null);
  const didRedirectRef = useRef(false);
  const maskedEmail = maskEmail(email);

  useEffect(() => {
    if (!isAuthenticated) {
      didRedirectRef.current = false;
      setIsRedirecting(false);
      if (isSessionExpired && !isLoading && (showOTP || otpVerified)) {
        setShowOTP(false);
        setOtpCode("");
        setOtpError("");
        setOtpVerified(false);
        lastAutoSubmittedRef.current = null;
        setResendMessage("");
      }
      return;
    }
    if (
      areRouteParamsReady &&
      !isLoading &&
      !isSessionExpired &&
      !didRedirectRef.current
    ) {
      didRedirectRef.current = true;
      setIsRedirecting(true);
      router.replace(nextPath);
    }
  }, [
    areRouteParamsReady,
    isAuthenticated,
    isLoading,
    isSessionExpired,
    nextPath,
    router,
    showOTP,
    otpVerified,
  ]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(
      () => setResendCooldown((prev) => prev - 1),
      LOGIN_RESEND_COOLDOWN_INTERVAL,
    );
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const submitCredentials = async () => {
    const emailErr = validateLoginField("email", email);
    const passwordErr = validateLoginField("password", password);
    if (emailErr || passwordErr) {
      setAuthError(null);
      setFieldErrors({ email: emailErr, password: passwordErr });
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await login(email.trim(), password, rememberMe);
      if (result.requiresOTP) {
        setAuthError(null);
        setShowOTP(true);
        setOtpCode("");
        setOtpError("");
        setOtpVerified(false);
        lastAutoSubmittedRef.current = null;
        setResendMessage("");
        setResendCooldown(60);
      } else if (result.success) {
        setAuthError(null);
        didRedirectRef.current = true;
        setIsRedirecting(true);
        router.replace(nextPath);
      } else {
        setAuthError(
          classifyAuthError(result.error || "Error al iniciar sesión"),
        );
      }
    } catch {
      setAuthError(classifyAuthError("Error al iniciar sesión"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitOTP = async (codeOverride?: string) => {
    if (isVerifyingRef.current) return;
    const code = sanitizeOtpCode(codeOverride ?? otpCode, OTP_LENGTH);
    if (code.length !== OTP_LENGTH) {
      setAuthError(null);
      setOtpError("Ingresá el código completo");
      setOtpShakeNonce((prev) => prev + 1);
      otpControlsRef.current?.focus();
      return;
    }
    isVerifyingRef.current = true;
    setOtpError("");
    setAuthError(null);
    setResendMessage("");
    setIsSubmitting(true);
    try {
      const result = await verifyOTP(code);
      if (result.success) {
        setOtpVerified(true);
        didRedirectRef.current = true;
        setIsRedirecting(true);
        router.replace(nextPath);
      } else {
        const feedback = classifyAuthError(result.error || "Código inválido");
        if (feedback.kind === "network") {
          setAuthError(feedback);
        } else {
          setOtpError(feedback.message);
          setOtpShakeNonce((prev) => prev + 1);
          requestAnimationFrame(() => otpControlsRef.current?.selectAll());
        }
      }
    } catch {
      setAuthError(classifyAuthError("Error al verificar código"));
    } finally {
      isVerifyingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleOtpCodeChange = (nextRaw: string) => {
    const next = sanitizeOtpCode(nextRaw, OTP_LENGTH);
    setOtpError("");
    setAuthError(null);
    setResendMessage("");
    if (next.length < OTP_LENGTH) {
      lastAutoSubmittedRef.current = null;
    }
    setOtpCode(next);
    if (
      next.length === OTP_LENGTH &&
      next !== lastAutoSubmittedRef.current &&
      !isVerifyingRef.current
    ) {
      lastAutoSubmittedRef.current = next;
      void submitOTP(next);
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setResendMessage("");
    try {
      const result = await resendOTP();
      if (result.success) {
        lastAutoSubmittedRef.current = null;
        setAuthError(null);
        setOtpCode("");
        setOtpError("");
        setOtpVerified(false);
        setOtpResendNonce((prev) => prev + 1);
        setResendMessage("Enviamos un nuevo código");
        setResendCooldown(60);
        otpControlsRef.current?.focus();
      } else {
        setAuthError(
          classifyAuthError(result.error || "Error al reenviar código"),
        );
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <Suspense fallback={null}>
        <LoginSearchParamsSync onChange={handleRouteParamsChange} />
      </Suspense>
      <div className="w-full max-w-105">
        <div className="fc-auth-shell rounded-3xl p-7 sm:p-9">
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-4 size-13 rounded-2xl bg-(--a-card-2) ring-1 ring-(--a-line) flex items-center justify-center">
              <AuthBrandLogo size={32} cls="size-8" />
            </div>
            {showOTP ? (
              <h1 className="text-[20px] sm:text-[21px] font-semibold tracking-tight leading-snug text-(--a-text) wrap-break-word text-balance">
                {maskedEmail
                  ? `Escribe el código que hemos enviado a ${maskedEmail}`
                  : "Escribe el código que hemos enviado a tu correo"}
              </h1>
            ) : (
              <>
                <h1 className="text-[22px] font-semibold tracking-tight text-(--a-text)">
                  Fiber Connect
                </h1>
                <p className="mt-1 text-[13.5px] font-medium text-(--a-muted)">
                  Iniciar sesión
                </p>
              </>
            )}
          </div>

          {showForgot ? (
            <LoginForgotStep
              email={email}
              isSubmitting={isSubmitting}
              retryRef={forgotRetryRef}
              onEmailChange={setEmail}
              onSubmittingChange={setIsSubmitting}
              onAuthError={setAuthError}
              onEmailFieldError={(msg) => setFieldErrors({ email: msg })}
              onResetCompleted={(msg) => {
                setShowForgot(false);
                setResendMessage(msg);
              }}
              onBack={() => {
                setShowForgot(false);
                setAuthError(null);
              }}
            />
          ) : !showOTP ? (
            <LoginCredentialsStep
              email={email}
              password={password}
              fieldErrors={fieldErrors}
              rememberMe={rememberMe}
              isSubmitting={isSubmitting || isRedirecting}
              resendMessage={resendMessage}
              onEmailChange={(next) => {
                setEmail(next);
                if (authError) setAuthError(null);
                if (fieldErrors.email) {
                  setFieldErrors((p) => ({
                    ...p,
                    email: validateLoginField("email", next),
                  }));
                }
              }}
              onPasswordChange={(next) => {
                setPassword(next);
                if (authError) setAuthError(null);
                if (fieldErrors.password) {
                  setFieldErrors((p) => ({
                    ...p,
                    password: validateLoginField("password", next),
                  }));
                }
              }}
              onFieldBlur={(field) =>
                setFieldErrors((p) => ({
                  ...p,
                  [field]: validateLoginField(
                    field,
                    field === "email" ? email : password,
                  ),
                }))
              }
              onRememberMeChange={setRememberMe}
              onOpenForgot={() => {
                setShowForgot(true);
                setAuthError(null);
              }}
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void submitCredentials();
              }}
            />
          ) : (
            <LoginOtpStep
              otpCode={otpCode}
              otpError={otpError}
              resendMessage={resendMessage}
              isSubmitting={isSubmitting}
              isVerified={otpVerified}
              isResending={isResending}
              resendCooldown={resendCooldown}
              shakeNonce={otpShakeNonce}
              resendNonce={otpResendNonce}
              otpControlsRef={otpControlsRef}
              onOtpCodeChange={handleOtpCodeChange}
              onBack={() => {
                setShowOTP(false);
                setAuthError(null);
                setOtpError("");
                setOtpVerified(false);
                lastAutoSubmittedRef.current = null;
                setResendMessage("");
                setOtpCode("");
              }}
              onResend={() => void handleResendOTP()}
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                void submitOTP();
              }}
            />
          )}

          {authError && (
            <div
              role="alert"
              data-kind={authError.kind}
              className={`a-feedback mt-5 px-3.5 py-3 flex items-center gap-3 ${
                isSubmitting ? "opacity-60" : ""
              }`}
            >
              {authError.kind === "network" ? (
                <>
                  <span className="size-8 rounded-lg bg-(--a-card) ring-1 ring-(--a-line) flex items-center justify-center shrink-0 text-(--a-muted)">
                    <FiWifiOff className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold text-(--a-text) leading-snug">
                      {authError.message}
                    </p>
                    <p className="text-[11.5px] text-(--a-muted) leading-snug">
                      Revisá tu conexión e intentá nuevamente
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      void (showForgot
                        ? forgotRetryRef.current?.()
                        : showOTP
                          ? submitOTP()
                          : submitCredentials())
                    }
                    className="a-btn-ghost h-8 px-2.5 text-[12px] text-(--a-text)! shrink-0 disabled:opacity-50"
                  >
                    Reintentar
                  </button>
                </>
              ) : (
                <>
                  <FiAlertCircle
                    className="size-4 shrink-0 text-(--a-bad)"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 text-[12.5px] font-medium text-(--a-text) leading-snug">
                    {authError.message}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAuthError(null)}
                    aria-label="Cerrar aviso"
                    className="size-7 rounded-lg flex items-center justify-center text-(--a-muted) hover:bg-(--a-hover) hover:text-(--a-text) shrink-0 cursor-pointer"
                  >
                    <FiX className="size-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
