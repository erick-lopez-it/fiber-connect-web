"use client";

import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Toast } from "./toast";

export interface ToastContextValue {
  notifications: Toast[];
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
  showWarning: (title: string, message?: string) => void;
  showInfo: (title: string, message?: string) => void;
  removeNotification: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let toastSeq = 0;

function createToastId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  toastSeq += 1;
  return `toast-${Date.now()}-${toastSeq}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Toast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const removeNotification = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addNotification = useCallback(
    (type: Toast["type"], title: string, message?: string, duration = 5000) => {
      const id = createToastId();
      const newToast: Toast = {
        id,
        type,
        title,
        message: message || title,
        duration,
      };

      setNotifications((prev) => [...prev, newToast]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setNotifications((prev) => prev.filter((n) => n.id !== id));
        }, duration);
        timersRef.current.set(id, timer);
      }
    },
    [],
  );

  const showSuccess = useCallback(
    (title: string, message?: string) =>
      addNotification("success", title, message),
    [addNotification],
  );
  const showError = useCallback(
    (title: string, message?: string) =>
      addNotification("error", title, message),
    [addNotification],
  );
  const showWarning = useCallback(
    (title: string, message?: string) =>
      addNotification("warning", title, message),
    [addNotification],
  );
  const showInfo = useCallback(
    (title: string, message?: string) =>
      addNotification("info", title, message),
    [addNotification],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      notifications,
      showSuccess,
      showError,
      showWarning,
      showInfo,
      removeNotification,
    }),
    [
      notifications,
      showSuccess,
      showError,
      showWarning,
      showInfo,
      removeNotification,
    ],
  );

  return <ToastContext value={value}>{children}</ToastContext>;
}

export function useToast(): ToastContextValue {
  const context = use(ToastContext);
  if (context === undefined) {
    throw new Error("useToast debe usarse dentro de ToastProvider");
  }
  return context;
}
