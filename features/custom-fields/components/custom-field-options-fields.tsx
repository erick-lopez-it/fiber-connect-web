"use client";

import type { CustomFieldType } from "../custom-fields.types";

interface CustomFieldOptionsFieldsProps {
  type: CustomFieldType;
  enumValues: string;
  minVal: string;
  maxVal: string;
  maxLength: string;
  defaultValue: string;
  errors: Record<string, string>;
  onChangeEnumValues: (val: string) => void;
  onChangeMinVal: (val: string) => void;
  onChangeMaxVal: (val: string) => void;
  onChangeMaxLength: (val: string) => void;
  onChangeDefaultValue: (val: string) => void;
  required: boolean;
  isPublic: boolean;
  onToggleRequired: () => void;
  onTogglePublic: () => void;
}

export default function CustomFieldOptionsFields({
  type,
  enumValues,
  minVal,
  maxVal,
  maxLength,
  defaultValue,
  errors,
  onChangeEnumValues,
  onChangeMinVal,
  onChangeMaxVal,
  onChangeMaxLength,
  onChangeDefaultValue,
  required,
  isPublic,
  onToggleRequired,
  onTogglePublic,
}: CustomFieldOptionsFieldsProps) {
  const switches = (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {[
        {
          id: "cf-required",
          label: "Obligatorio",
          checked: required,
          toggle: onToggleRequired,
        },
        {
          id: "cf-public",
          label: "Visible públicamente",
          checked: isPublic,
          toggle: onTogglePublic,
        },
      ].map((sw) => (
        <div key={sw.id} className="t-toggle-box">
          <label
            htmlFor={sw.id}
            className="text-[13px] font-semibold text-(--t-text) cursor-pointer"
          >
            {sw.label}
          </label>
          <button
            type="button"
            id={sw.id}
            role="switch"
            aria-checked={sw.checked}
            data-checked={sw.checked}
            onClick={sw.toggle}
            className="t-switch"
          >
            <span className="t-switch-thumb" />
          </button>
        </div>
      ))}
    </div>
  );

  if (type === "enum") {
    return (
      <div className="space-y-4">
        <div>
          <label htmlFor="cf-enum" className="t-field-label">
            Opciones permitidas
          </label>
          <textarea
            id="cf-enum"
            rows={3}
            value={enumValues}
            onChange={(e) => onChangeEnumValues(e.target.value)}
            aria-describedby="cf-enum-help"
            className="t-textarea w-full"
          />
          <p id="cf-enum-help" className="t-field-help">
            Una por línea o separadas por coma. Por ejemplo: Residencial,
            Comercial, Corporativo.
          </p>
          {errors.enumValues && (
            <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
              {errors.enumValues}
            </span>
          )}
        </div>
        {switches}
      </div>
    );
  }

  if (type === "number" || type === "currency") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="cf-min" className="t-field-label">
              <span>Mínimo</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="cf-min"
              type="number"
              step="any"
              value={minVal}
              onChange={(e) => onChangeMinVal(e.target.value)}
              className="t-input w-full"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="cf-max" className="t-field-label">
              <span>Máximo</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="cf-max"
              type="number"
              step="any"
              value={maxVal}
              onChange={(e) => onChangeMaxVal(e.target.value)}
              className="t-input w-full"
            />
            {errors.maxVal && (
              <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
                {errors.maxVal}
              </span>
            )}
          </div>
        </div>
        {switches}
      </div>
    );
  }

  if (type === "text" || type === "email" || type === "phone") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="cf-maxlen" className="t-field-label">
              <span>Longitud máxima</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="cf-maxlen"
              type="number"
              min={1}
              value={maxLength}
              onChange={(e) => onChangeMaxLength(e.target.value)}
              className="t-input w-full"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="cf-default" className="t-field-label">
              <span>Valor por defecto</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <input
              id="cf-default"
              type="text"
              value={defaultValue}
              onChange={(e) => onChangeDefaultValue(e.target.value)}
              className="t-input w-full"
            />
          </div>
        </div>
        {switches}
      </div>
    );
  }

  if (type === "boolean") {
    return (
      <div className="space-y-4">
        <div>
          <label htmlFor="cf-default-bool" className="t-field-label">
            <span>Valor por defecto</span>
            <span className="t-field-optional">Opcional</span>
          </label>
          <select
            id="cf-default-bool"
            value={defaultValue}
            onChange={(e) => onChangeDefaultValue(e.target.value)}
            className="t-select custom-select w-full"
          >
            <option value="">Sin definir</option>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        </div>
        {switches}
      </div>
    );
  }

  return switches;
}
