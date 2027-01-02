"use client";

import {
  type ClipboardEvent,
  type FormEvent,
  type MutableRefObject,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { FiAlertCircle, FiArrowLeft, FiCheck } from "react-icons/fi";
import {
  applyOtpPaste,
  computeOtpSlotStates,
  OTP_LENGTH,
  OTP_SLOTS,
  sanitizeOtpCode,
} from "./auth-form.utils";

export interface OtpControlsHandle {
  focus: () => void;
  selectAll: () => void;
}

interface LoginOtpStepProps {
  otpCode: string;
  otpError: string;
  resendMessage: string;
  isSubmitting: boolean;
  isVerified: boolean;
  isResending: boolean;
  resendCooldown: number;
  shakeNonce: number;
  resendNonce: number;
  otpControlsRef: MutableRefObject<OtpControlsHandle | null>;
  onOtpCodeChange: (nextCode: string) => void;
  onBack: () => void;
  onResend: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function LoginOtpStep({
  otpCode,
  otpError,
  resendMessage,
  isSubmitting,
  isVerified,
  isResending,
  resendCooldown,
  shakeNonce,
  resendNonce,
  otpControlsRef,
  onOtpCodeChange,
  onBack,
  onResend,
  onSubmit,
}: LoginOtpStepProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const groupRef = useRef<HTMLDivElement | null>(null);
  const otpAbortRef = useRef<AbortController | null>(null);
  const onOtpCodeChangeRef = useRef(onOtpCodeChange);
  onOtpCodeChangeRef.current = onOtpCodeChange;

  const [isFocused, setIsFocused] = useState(false);
  const [selection, setSelection] = useState<[number, number]>([0, 0]);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);

  const syncSelection = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    setSelection([start, end]);
  }, []);

  const stopWebOtpListener = useCallback(() => {
    if (otpAbortRef.current) {
      otpAbortRef.current.abort();
      otpAbortRef.current = null;
    }
  }, []);

  useEffect(() => {
    otpControlsRef.current = {
      focus: () => {
        const input = inputRef.current;
        if (!input) return;
        input.focus();
        const pos = Math.min(input.value.length, OTP_LENGTH);
        input.setSelectionRange(pos, pos);
        setSelection([pos, pos]);
      },
      selectAll: () => {
        const input = inputRef.current;
        if (!input) return;
        input.focus();
        input.setSelectionRange(0, input.value.length);
        setSelection([0, input.value.length]);
      },
    };
    inputRef.current?.focus();
    return () => {
      otpControlsRef.current = null;
    };
  }, [otpControlsRef]);

  useEffect(() => {
    if (resendNonce < 0) return;
    if (
      typeof window === "undefined" ||
      !("OTPCredential" in window) ||
      !navigator.credentials?.get
    ) {
      return;
    }

    stopWebOtpListener();
    const ac = new AbortController();
    otpAbortRef.current = ac;

    void navigator.credentials
      .get({
        otp: { transport: ["sms"] },
        signal: ac.signal,
      } as CredentialRequestOptions)
      .then((credential) => {
        if (!credential || !("code" in credential)) return;
        const rawCode = String((credential as { code?: unknown }).code ?? "");
        const sanitized = sanitizeOtpCode(rawCode, OTP_LENGTH);
        if (sanitized.length === OTP_LENGTH) {
          onOtpCodeChangeRef.current(sanitized);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      });

    return () => {
      stopWebOtpListener();
    };
  }, [resendNonce, stopWebOtpListener]);

  const handleGroupPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const group = groupRef.current;
    if (!group) return;
    const rect = group.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    const slot = Math.min(
      OTP_LENGTH - 1,
      Math.max(0, Math.floor(ratio * OTP_LENGTH)),
    );
    setHoveredSlot(slot);
  };

  const handleInputPointerUp = (e: PointerEvent<HTMLInputElement>) => {
    const input = inputRef.current;
    const group = groupRef.current;
    if (!input || !group) return;

    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    if (start !== end) {
      setSelection([start, end]);
      return;
    }

    const rect = group.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    const clickedSlot = Math.min(
      OTP_LENGTH - 1,
      Math.max(0, Math.floor(ratio * OTP_LENGTH)),
    );

    if (clickedSlot < otpCode.length) {
      input.setSelectionRange(clickedSlot, clickedSlot + 1);
      setSelection([clickedSlot, clickedSlot + 1]);
    } else {
      const nextPos = otpCode.length;
      input.setSelectionRange(nextPos, nextPos);
      setSelection([nextPos, nextPos]);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (isSubmitting || isVerified) return;
    const input = e.currentTarget;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? start;
    const next = applyOtpPaste(
      otpCode,
      start,
      end,
      e.clipboardData.getData("text"),
      OTP_LENGTH,
    );
    if (next === otpCode) return;

    stopWebOtpListener();
    onOtpCodeChange(next);
    const caretPos = Math.min(next.length, OTP_LENGTH);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.setSelectionRange(caretPos, caretPos);
        setSelection([caretPos, caretPos]);
      }
    });
  };

  const handleChange = (rawValue: string) => {
    if (isSubmitting || isVerified) return;
    const next = sanitizeOtpCode(rawValue, OTP_LENGTH);
    if (next.length === OTP_LENGTH) {
      stopWebOtpListener();
    }
    onOtpCodeChange(next);
    requestAnimationFrame(syncSelection);
  };

  const handleFormSubmit = (e: FormEvent) => {
    stopWebOtpListener();
    onSubmit(e);
  };

  const slots = computeOtpSlotStates(otpCode, selection, isFocused, OTP_LENGTH);
  const describedBy =
    [
      otpError ? "login-otp-error" : null,
      resendMessage ? "login-otp-status" : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <form
      key="otp-step"
      onSubmit={handleFormSubmit}
      noValidate
      className="login-step-enter space-y-5"
    >
      <div>
        <label htmlFor="login-otp-code" className="sr-only">
          Código de verificación
        </label>

        <div
          key={shakeNonce}
          ref={groupRef}
          onPointerMove={handleGroupPointerMove}
          onPointerLeave={() => setHoveredSlot(null)}
          className={`a-otp-group${shakeNonce > 0 && otpError ? " a-otp-shake" : ""}`}
        >
          {OTP_SLOTS.map((slotKey, index) => {
            const slot = slots[index];
            return (
              <div
                key={slotKey}
                aria-hidden="true"
                data-filled={slot.isFilled}
                data-active={slot.isActive && !isSubmitting && !isVerified}
                data-selected={slot.isSelected && !isSubmitting && !isVerified}
                data-hovered={
                  hoveredSlot === index && !isSubmitting && !isVerified
                }
                data-invalid={Boolean(otpError)}
                data-verifying={isSubmitting}
                data-verified={isVerified}
                className="a-otp-slot"
              >
                {slot.char ? (
                  <span>{slot.char}</span>
                ) : slot.showCaret && !isSubmitting && !isVerified ? (
                  <span className="a-otp-caret" />
                ) : null}
              </div>
            );
          })}

          <input
            ref={inputRef}
            id="login-otp-code"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            pattern="\d{6}"
            maxLength={OTP_LENGTH}
            readOnly={isSubmitting || isVerified}
            aria-busy={isSubmitting}
            aria-invalid={Boolean(otpError)}
            aria-describedby={describedBy}
            value={otpCode}
            onFocus={() => {
              setIsFocused(true);
              requestAnimationFrame(syncSelection);
            }}
            onBlur={() => setIsFocused(false)}
            onSelect={syncSelection}
            onKeyUp={syncSelection}
            onPointerUp={handleInputPointerUp}
            onPaste={handlePaste}
            onChange={(e) => handleChange(e.target.value)}
            className="a-otp-input"
          />
        </div>

        {otpError && (
          <p
            id="login-otp-error"
            role="alert"
            className="mt-2.5 flex items-center justify-center gap-1.5 text-[12px] font-medium text-(--a-bad)"
          >
            <FiAlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{otpError}</span>
          </p>
        )}

        {resendMessage && !otpError && (
          <p
            id="login-otp-status"
            role="status"
            className="mt-2.5 text-center text-[12px] font-medium text-(--a-good)"
          >
            {resendMessage}
          </p>
        )}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => {
            stopWebOtpListener();
            onResend();
          }}
          disabled={
            resendCooldown > 0 || isResending || isVerified || isSubmitting
          }
          className="a-btn-secondary"
        >
          {isResending ? (
            <>
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-current/25 border-t-current"
              />
              <span>Reenviando…</span>
            </>
          ) : resendCooldown > 0 ? (
            <>
              <span>Reenviar código</span>
              <span className="text-(--a-muted)">({resendCooldown}s)</span>
            </>
          ) : (
            <span>Reenviar código</span>
          )}
        </button>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || isVerified}
        aria-busy={isSubmitting}
        className="a-btn-primary w-full"
      >
        {isVerified ? (
          <>
            <FiCheck className="size-4.5" aria-hidden="true" />
            <span className="sr-only">Código verificado</span>
          </>
        ) : isSubmitting ? (
          <>
            <span aria-hidden="true" className="a-btn-dots">
              <span />
              <span />
              <span />
            </span>
            <span className="sr-only">Verificando código</span>
          </>
        ) : (
          <span>Siguiente</span>
        )}
      </button>

      <div className="flex justify-center pt-0.5">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting || isVerified}
          className="a-btn-ghost"
        >
          <FiArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Volver</span>
        </button>
      </div>
    </form>
  );
}
