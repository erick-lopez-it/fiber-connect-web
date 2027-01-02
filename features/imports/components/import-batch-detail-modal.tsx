"use client";

import { useId } from "react";
import { FiFileText, FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import type { ImportBatchDetail } from "../imports.types";

interface ImportBatchDetailModalProps {
  detail: ImportBatchDetail | null;
  onClose: () => void;
}

export default function ImportBatchDetailModal({
  detail,
  onClose,
}: ImportBatchDetailModalProps) {
  const titleId = useId();
  if (!detail) return null;

  const metrics = [
    { label: "Insertados", value: detail.insertedCount, isError: false },
    { label: "Actualizados", value: detail.updatedCount, isError: false },
    { label: "Omitidos", value: detail.skippedCount, isError: false },
    { label: "Errores", value: detail.failedCount, isError: true },
  ] as const;

  return (
    <ModalDialog
      isOpen
      onClose={onClose}
      ariaLabelledBy={titleId}
      className="w-full max-w-xl"
    >
      <div className="modal-container relative p-5 sm:p-6 w-full max-h-[85vh] overflow-y-auto space-y-5">
        <div className="t-chead justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="t-disc">
              <FiFileText className="size-4" />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-[17px] font-semibold text-(--t-text) leading-tight"
              >
                Detalle de lote
              </h2>
              <p className="text-[12.5px] text-(--t-muted) mt-0.5 truncate">
                {detail.fileName || detail.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="t-ibtn shrink-0"
            aria-label="Cerrar detalle"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 tabular-nums">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-2xl bg-(--t-card-2) p-3.5 min-w-0"
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`t-tick ${
                    m.value === 0
                      ? "t-tick-muted"
                      : m.isError
                        ? "bg-(--t-bad)!"
                        : ""
                  }`}
                />
                <p className="text-[12px] font-medium text-(--t-muted) truncate">
                  {m.label}
                </p>
              </div>
              <p
                className={`mt-2 text-[20px] font-semibold leading-none ${
                  m.value === 0
                    ? "text-(--t-muted)"
                    : m.isError
                      ? "text-(--t-bad)"
                      : "text-(--t-text)"
                }`}
              >
                {m.value}
              </p>
            </div>
          ))}
        </div>

        {detail.errors && detail.errors.length > 0 && (
          <div className="rounded-[14px] bg-(--t-bad-soft) p-4 text-[12.5px] text-(--t-bad) space-y-1.5 min-w-0">
            <p className="font-semibold">Errores registrados:</p>
            <ul className="list-disc pl-5 space-y-0.5 max-h-40 overflow-y-auto tabular-nums wrap-break-word">
              {detail.errors.map((err, idx) => (
                <li key={`${err.row ?? err.rowIndex ?? idx}-${err.message}`}>
                  Fila {(err.row ?? err.rowIndex ?? idx) + 1}: {err.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-(--t-line)">
          <button type="button" onClick={onClose} className="t-btn">
            Cerrar
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
