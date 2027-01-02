"use client";

import { FiCheck } from "react-icons/fi";

interface SuccessScreenProps {
  title: string;
  referenceNumber: string;
  referenceLabel: string;
  total?: number;
  message?: string;
  onClose: () => void;
}

export default function SuccessScreen({
  title,
  referenceNumber,
  referenceLabel,
  total,
  message,
  onClose,
}: SuccessScreenProps) {
  return (
    <div className="text-center py-4 sm:py-6">
      <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 rounded-full flex items-center justify-center bg-green-100 dark:bg-green-900/20">
        <FiCheck className="w-6 h-6 sm:w-8 sm:h-8 text-green-600 dark:text-green-400" />
      </div>

      <h3 className="text-base sm:text-lg font-semibold mb-2 text-(--text)">
        {title}
      </h3>

      <div className="space-y-1 sm:space-y-2 mb-4 sm:mb-6">
        <p className="text-xs sm:text-sm text-(--text-secondary)">
          Número de {referenceLabel}:
        </p>
        <p className="text-lg sm:text-xl font-bold text-(--primary)">
          {referenceNumber}
        </p>
        {total !== undefined && (
          <p className="text-xs sm:text-sm text-(--text-secondary)">
            Total: ${total.toLocaleString("es-AR")}
          </p>
        )}
        {message && (
          <p className="text-xs sm:text-sm mt-2 text-(--text-secondary)">
            {message}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full py-2 sm:py-2.5 text-white text-xs sm:text-sm font-semibold rounded-lg bg-(--primary) hover:opacity-90 transition-opacity"
      >
        Cerrar
      </button>
    </div>
  );
}
