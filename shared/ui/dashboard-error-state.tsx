"use client";

import { FiAlertCircle, FiRefreshCw, FiWifiOff } from "react-icons/fi";

interface DashboardErrorStateProps {
  title: string;
  description?: string;
  isNetworkError?: boolean;
  onRetry?: () => void;
}

export function DashboardErrorState({
  title,
  description,
  isNetworkError = false,
  onRetry,
}: DashboardErrorStateProps) {
  const Icon = isNetworkError ? FiWifiOff : FiAlertCircle;

  return (
    <div
      data-card
      role="alert"
      className="t-card p-8 flex flex-col items-center justify-center text-center gap-3.5 min-h-56"
    >
      <span className="size-11 rounded-full bg-(--t-bad-soft) text-(--t-bad) flex items-center justify-center shrink-0">
        <Icon className="size-5" />
      </span>

      <div className="space-y-1 max-w-md">
        <h3 className="text-[15.5px] font-semibold text-(--t-text)">{title}</h3>
        {description && (
          <p className="text-[13px] text-(--t-muted) leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {onRetry && (
        <button type="button" onClick={onRetry} className="t-btn mt-1">
          <FiRefreshCw className="size-4" />
          Reintentar
        </button>
      )}
    </div>
  );
}
