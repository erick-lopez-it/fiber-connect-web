"use client";

import type { ElementType, HTMLAttributes, ReactNode } from "react";

export interface ProfileFormInputProps {
  id: string;
  label: string;
  icon?: ElementType;
  type?: string;
  value: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  minLength?: number;
  maxLength?: number;
  autoComplete?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  rightAddon?: ReactNode;
  className?: string;
}

export function ProfileFormInput({
  id,
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  onBlur,
  placeholder,
  optional = false,
  hint,
  error,
  minLength,
  maxLength,
  autoComplete,
  inputMode,
  rightAddon,
  className = "",
}: ProfileFormInputProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="t-field-label">
        <span className="inline-flex items-center gap-1.5">
          {Icon && <Icon className="text-(--t-muted) size-3.5" />}
          {label}
        </span>
        {optional && <span className="t-field-optional">Opcional</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`t-input w-full ${rightAddon ? "pr-10" : ""}`}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          autoComplete={autoComplete}
          inputMode={inputMode}
        />
        {rightAddon && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
            {rightAddon}
          </div>
        )}
      </div>
      {hint && (
        <p id={hintId} className="t-field-help">
          {hint}
        </p>
      )}
      {error && (
        <span
          id={errorId}
          role="alert"
          className="text-(--t-bad) text-xs mt-1 block"
        >
          {error}
        </span>
      )}
    </div>
  );
}
