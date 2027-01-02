"use client";

import { type ComponentType, useEffect, useRef } from "react";
import { FiAlertTriangle, FiCheck, FiInfo } from "react-icons/fi";

export type ToastType = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

export type ToastNotification = Toast;

const TOAST_ICONS: Record<
  ToastType,
  { Icon: ComponentType<{ className?: string }>; toneClass: string }
> = {
  success: {
    Icon: FiCheck,
    toneClass: "text-[#8fd3a8] dark:text-[#2c6e46]",
  },
  error: {
    Icon: FiAlertTriangle,
    toneClass: "text-[#ff9c90] dark:text-[#b0372f]",
  },
  warning: {
    Icon: FiAlertTriangle,
    toneClass: "text-[#f0bf63] dark:text-[#8a5a00]",
  },
  info: {
    Icon: FiInfo,
    toneClass: "text-[#a9c1ec] dark:text-[#2f4d82]",
  },
};

const GENERIC_TITLES = new Set([
  "éxito",
  "exito",
  "error",
  "aviso",
  "atención",
  "atencion",
  "eliminado",
  "listo",
]);

function stripTrailingPeriod(text?: string): string {
  return (text ?? "").trim().replace(/\.+$/, "");
}

export function formatToastText(title?: string, message?: string): string {
  const cleanTitle = stripTrailingPeriod(title);
  const cleanMessage = stripTrailingPeriod(message);
  if (!cleanTitle) return cleanMessage;
  if (cleanMessage && GENERIC_TITLES.has(cleanTitle.toLowerCase())) {
    return cleanMessage;
  }
  return cleanTitle;
}

interface ToastProps {
  notification: Toast;
  onClose: (id: string) => void;
}

export default function ToastItem({ notification, onClose }: ToastProps) {
  const { id, type, title, message } = notification;
  const config = TOAST_ICONS[type] ?? TOAST_ICONS.info;
  const { Icon, toneClass } = config;
  const singleLine = formatToastText(title, message);
  const isError = type === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <button
        type="button"
        onClick={() => onClose(id)}
        title="Clic para cerrar"
        className="fc-toast text-left"
      >
        <Icon className={`size-4 shrink-0 ${toneClass}`} />
        <span className="truncate">{singleLine}</span>
      </button>
    </div>
  );
}

interface ToastContainerProps {
  notifications: Toast[];
  onClose: (id: string) => void;
}

export function ToastContainer({
  notifications,
  onClose,
}: ToastContainerProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const hasNotifications = notifications.length > 0;

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;
    const supportsPopover = typeof el.showPopover === "function";
    if (hasNotifications && supportsPopover) {
      try {
        if (!el.matches(":popover-open")) el.showPopover();
      } catch {}
    }
    return () => {
      if (!supportsPopover) return;
      try {
        if (el.matches(":popover-open")) el.hidePopover();
      } catch {}
    };
  }, [hasNotifications]);

  if (!hasNotifications) return null;

  return (
    <div ref={popoverRef} popover="manual" className="fc-toasts">
      {notifications.map((notification) => (
        <ToastItem
          key={notification.id}
          notification={notification}
          onClose={onClose}
        />
      ))}
    </div>
  );
}
