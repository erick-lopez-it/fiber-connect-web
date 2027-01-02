"use client";

import { useEffect, useId, useRef } from "react";
import { FiAlertTriangle, FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: "danger" | "warning" | "info";
  isLoading?: boolean;
}

const BUTTON_COLORS = {
  danger: "bg-red-600 hover:bg-red-700",
  warning: "bg-yellow-600 hover:bg-yellow-700",
  info: "bg-blue-600 hover:bg-blue-700",
} as const;

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  type = "danger",
  isLoading = false,
}: ConfirmModalProps) {
  const titleId = useId();
  const descId = useId();
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const buttonColor = BUTTON_COLORS[type] ?? BUTTON_COLORS.danger;

  useEffect(() => {
    if (isOpen) {
      cancelButtonRef.current?.focus();
    }
  }, [isOpen]);

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      dismissible={!isLoading}
      ariaLabelledBy={titleId}
      ariaDescribedBy={descId}
      className="w-full max-w-md"
    >
      <div className="rounded-lg sm:rounded-xl shadow-xl w-full p-4 sm:p-5 lg:p-6 border bg-(--background-secondary) border-(--border-color)">
        <div className="flex items-start">
          <div className="shrink-0">
            <FiAlertTriangle
              className="h-5 w-5 sm:h-6 sm:w-6 text-red-600"
              aria-hidden="true"
            />
          </div>
          <div className="ml-2.5 sm:ml-3 flex-1 min-w-0">
            <h3
              id={titleId}
              className="text-sm sm:text-base lg:text-lg font-semibold text-(--text) pr-2"
            >
              {title}
            </h3>
            <div className="mt-1.5 sm:mt-2">
              <p
                id={descId}
                className="text-xs sm:text-sm text-(--text-secondary)"
              >
                {message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="shrink-0 ml-1.5 sm:ml-3 p-1 rounded-[10px] transition-colors text-(--text-secondary) hover:text-(--text) hover:bg-(--hover-bg) disabled:opacity-50"
            aria-label="Cerrar diálogo de confirmación"
          >
            <FiX className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-(--border-color) pt-4">
          <button
            ref={cancelButtonRef}
            type="button"
            className="w-full sm:w-auto px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-[10px] border transition-colors text-(--text) bg-transparent border-(--border-color) hover:bg-(--hover-bg)"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`w-full sm:w-auto px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${buttonColor}`}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                <span className="animate-spin rounded-full h-3.5 w-3.5 sm:h-4 sm:w-4 border-b-2 border-white" />
                <span className="text-xs sm:text-sm">Procesando...</span>
              </span>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
