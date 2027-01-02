"use client";

import { useEffect, useId, useState } from "react";
import { FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import { isValidEmail } from "@/shared/utils/form-validation";
import type {
  Dataset,
  DatasetRecord,
  DatasetRecordPayload,
} from "../datasets.types";
import {
  extractRecordData,
  parseDatasetFieldValue,
  toInputFieldValue,
} from "../datasets.utils";

interface DatasetRecordModalProps {
  isOpen: boolean;
  dataset: Dataset;
  editingRecord: DatasetRecord | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: DatasetRecordPayload) => Promise<void> | void;
}

export function DatasetRecordModal({
  isOpen,
  dataset,
  editingRecord,
  isSubmitting,
  onClose,
  onSubmit,
}: DatasetRecordModalProps) {
  const titleId = useId();
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    const rawData = editingRecord ? extractRecordData(editingRecord) : {};
    const initial: Record<string, string | boolean> = {};
    for (const col of dataset.columns) {
      initial[col.key] = toInputFieldValue(rawData[col.key], col);
    }
    setValues(initial);
    setErrors({});
  }, [isOpen, dataset, editingRecord]);

  const setField = (key: string, val: string | boolean) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const data: Record<string, unknown> = {};

    for (const col of dataset.columns) {
      const raw = values[col.key] ?? (col.type === "boolean" ? false : "");
      if (col.type !== "boolean") {
        const text = String(raw).trim();
        if (col.required && !text) {
          nextErrors[col.key] = "Este campo es obligatorio";
          continue;
        }
        if (text) {
          if (col.type === "email" && !isValidEmail(text)) {
            nextErrors[col.key] = "Ingresá un email válido";
            continue;
          }
          if (
            (col.type === "number" || col.type === "currency") &&
            !Number.isFinite(Number(text.replace(",", ".")))
          ) {
            nextErrors[col.key] = "Ingresá un número válido";
            continue;
          }
        }
      }
      const parsed = parseDatasetFieldValue(raw, col);
      if (parsed !== undefined) {
        data[col.key] = parsed;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const extKeyVal = dataset.externalKeyColumn
      ? data[dataset.externalKeyColumn]
      : undefined;

    await onSubmit({
      data,
      ...(extKeyVal !== undefined && extKeyVal !== null && extKeyVal !== ""
        ? { externalKey: String(extKeyVal) }
        : {}),
    });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      dismissible={!isSubmitting}
      ariaLabelledBy={titleId}
      className="w-full max-w-lg"
    >
      <div className="modal-container relative p-6 w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2
              id={titleId}
              className="text-[19px] font-semibold tracking-[-0.015em] text-(--t-text)"
            >
              {editingRecord ? "Editar registro" : "Nuevo registro"}
            </h2>
            <p className="text-[12px] text-(--t-muted)">{dataset.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="t-ibtn size-8"
            aria-label="Cerrar"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {dataset.columns.map((col) => {
            const inputId = `rec-${col.key}`;
            const val = values[col.key];
            const err = errors[col.key];

            if (col.type === "boolean") {
              const checked = Boolean(val);
              return (
                <div key={col.key} className="t-toggle-box">
                  <span className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] font-medium text-(--t-text)">
                    <span>{col.label}</span>
                    {!col.required && (
                      <span className="t-field-optional">Opcional</span>
                    )}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={col.label}
                    data-checked={checked}
                    onClick={() => setField(col.key, !checked)}
                    className="t-switch"
                  >
                    <span className="t-switch-thumb" />
                  </button>
                </div>
              );
            }

            return (
              <div key={col.key}>
                <label htmlFor={inputId} className="t-field-label">
                  <span>
                    {col.label}
                    {col.type === "currency" ? " (ARS)" : ""}
                  </span>
                  {!col.required && (
                    <span className="t-field-optional">Opcional</span>
                  )}
                </label>

                {col.type === "enum" ? (
                  <select
                    id={inputId}
                    value={String(val ?? "")}
                    onChange={(e) => setField(col.key, e.target.value)}
                    aria-invalid={Boolean(err)}
                    className="t-select w-full"
                  >
                    <option value="">Seleccioná una opción…</option>
                    {(col.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={inputId}
                    type={
                      col.type === "number" || col.type === "currency"
                        ? "number"
                        : col.type === "date"
                          ? "date"
                          : col.type === "email"
                            ? "email"
                            : col.type === "phone"
                              ? "tel"
                              : "text"
                    }
                    step={
                      col.type === "currency"
                        ? "0.01"
                        : col.type === "number"
                          ? "any"
                          : undefined
                    }
                    value={String(val ?? "")}
                    onChange={(e) => setField(col.key, e.target.value)}
                    aria-invalid={Boolean(err)}
                    className="t-input w-full"
                  />
                )}

                {err && (
                  <span
                    role="alert"
                    className="text-(--t-bad) text-xs mt-1 block"
                  >
                    {err}
                  </span>
                )}
              </div>
            );
          })}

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
                : editingRecord
                  ? "Guardar cambios"
                  : "Crear registro"}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
