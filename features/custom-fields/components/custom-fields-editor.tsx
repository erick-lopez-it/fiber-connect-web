"use client";

import { useId } from "react";
import type {
  CustomFieldDefinition,
  CustomFieldEntity,
  CustomFieldValues,
} from "../custom-fields.types";
import { useCustomFields } from "../hooks/use-custom-fields";

export interface CustomFieldsEditorProps {
  entity: CustomFieldEntity;
  values: CustomFieldValues;
  onChange: (next: CustomFieldValues) => void;
  errors?: Record<string, string>;
  definitions?: readonly CustomFieldDefinition[];
  title?: string;
  disabled?: boolean;
  compact?: boolean;
}

export default function CustomFieldsEditor({
  entity,
  values,
  onChange,
  errors,
  definitions: providedDefinitions,
  title = "Campos personalizados",
  disabled = false,
  compact = false,
}: CustomFieldsEditorProps) {
  const baseId = useId();
  const { definitions: fetchedDefinitions, loading } = useCustomFields(entity, {
    enabled: providedDefinitions === undefined,
  });

  const definitions = providedDefinitions ?? fetchedDefinitions;
  if (
    (providedDefinitions === undefined && loading) ||
    definitions.length === 0
  ) {
    return null;
  }

  const updateKey = (key: string, value: unknown) => {
    onChange({ ...values, [key]: value });
  };

  return (
    <div
      className={
        compact
          ? "space-y-3 pt-3 border-t border-(--t-line) min-w-0"
          : "space-y-4 min-w-0"
      }
    >
      <div className="flex items-center gap-2 min-w-0">
        <i className="t-tick t-tick-ink h-3.5!" aria-hidden="true" />
        <h3 className="text-[12.5px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
          {title}
        </h3>
      </div>

      <div
        className={
          compact ? "space-y-3" : "grid grid-cols-1 gap-4 sm:grid-cols-2"
        }
      >
        {definitions.map((def) => {
          const inputId = `${baseId}-${def.key}`;
          const errorId = `${inputId}-err`;
          const fieldError = errors?.[def.key];
          const rawValue = values[def.key] ?? def.options?.defaultValue ?? "";
          const strValue =
            rawValue === null || rawValue === undefined ? "" : String(rawValue);

          if (def.type === "boolean") {
            const checked = Boolean(rawValue === true || rawValue === "true");
            return (
              <div key={def.id} className="t-toggle-box">
                <div className="min-w-0">
                  <label
                    htmlFor={inputId}
                    className="text-[13px] font-semibold text-(--t-text) cursor-pointer flex flex-wrap items-baseline gap-x-1.5"
                  >
                    <span>{def.label}</span>
                    {!def.required && (
                      <span className="t-field-optional">Opcional</span>
                    )}
                  </label>
                  {def.description && (
                    <p className="text-[11.5px] text-(--t-muted) truncate">
                      {def.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  id={inputId}
                  role="switch"
                  disabled={disabled}
                  aria-checked={checked}
                  data-checked={checked}
                  onClick={() => updateKey(def.key, !checked)}
                  className="t-switch shrink-0"
                >
                  <span className="t-switch-thumb" />
                </button>
              </div>
            );
          }

          return (
            <div key={def.id} className="min-w-0">
              <label htmlFor={inputId} className="t-field-label">
                <span>{def.label}</span>
                {!def.required && (
                  <span className="t-field-optional">Opcional</span>
                )}
              </label>

              {def.type === "enum" ? (
                <select
                  id={inputId}
                  disabled={disabled}
                  value={strValue}
                  onChange={(e) => updateKey(def.key, e.target.value)}
                  aria-required={def.required}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? errorId : undefined}
                  className="t-select custom-select w-full"
                >
                  <option value="">Seleccionar…</option>
                  {(def.options?.values ?? []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : def.type === "currency" ? (
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-(--t-muted)">
                    $
                  </span>
                  <input
                    id={inputId}
                    type="number"
                    step="0.01"
                    min={def.options?.min}
                    max={def.options?.max}
                    disabled={disabled}
                    value={strValue}
                    onChange={(e) => updateKey(def.key, e.target.value)}
                    aria-required={def.required}
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? errorId : undefined}
                    className="t-input w-full pl-7"
                  />
                </div>
              ) : (
                <input
                  id={inputId}
                  type={
                    def.type === "number"
                      ? "number"
                      : def.type === "date"
                        ? "date"
                        : def.type === "email"
                          ? "email"
                          : def.type === "phone"
                            ? "tel"
                            : "text"
                  }
                  step={def.type === "number" ? "any" : undefined}
                  min={def.type === "number" ? def.options?.min : undefined}
                  max={def.type === "number" ? def.options?.max : undefined}
                  maxLength={def.options?.maxLength}
                  disabled={disabled}
                  value={strValue}
                  onChange={(e) => updateKey(def.key, e.target.value)}
                  aria-required={def.required}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? errorId : undefined}
                  className="t-input w-full"
                />
              )}

              {def.description && !fieldError && (
                <p className="t-field-help">{def.description}</p>
              )}
              {fieldError && (
                <span
                  id={errorId}
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {fieldError}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
