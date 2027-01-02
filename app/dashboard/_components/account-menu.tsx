"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  FiHelpCircle,
  FiLogOut,
  FiMoon,
  FiSettings,
  FiSun,
  FiUser,
} from "react-icons/fi";
import { useTheme } from "@/shared/hooks/use-theme";
import { triggerThemeTransition } from "@/shared/utils/theme-transition";

interface AccountPopoverMenuProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onOpenShortcuts: () => void;
  onOpenHelp: () => void;
  onLogout: () => void;
  placement?: "sidebar" | "sidebar-rail" | "header" | "header-left";
}

function KeyboardIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="5" width="20" height="14" rx="2.5" />
      <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 15h6" />
    </svg>
  );
}

export default function AccountPopoverMenu({
  isOpen,
  onClose,
  userName,
  onOpenShortcuts,
  onOpenHelp,
  onLogout,
  placement = "header",
}: AccountPopoverMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        !(target instanceof Element && target.closest("[data-account-trigger]"))
      ) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const positionClass =
    placement === "sidebar"
      ? "bottom-full left-0 right-0 mb-2"
      : placement === "sidebar-rail"
        ? "bottom-0 left-full ml-3 w-60"
        : placement === "header-left"
          ? "top-full left-0 mt-2 w-60 max-[760px]:left-auto max-[760px]:right-0"
          : "top-full right-0 mt-2 w-60";

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Menú de cuenta"
      className={`absolute ${positionClass} z-70 max-w-[calc(100vw-24px)] rounded-[22px] bg-(--t-raised) text-(--t-text) p-2 shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)]`}
    >
      <p className="px-3 pt-2 pb-1.5 text-[11px] font-bold tracking-[0.07em] uppercase text-(--t-faint) truncate">
        {userName}
      </p>

      <div className="space-y-0.5">
        <Link
          href="/dashboard/profile"
          role="menuitem"
          onClick={onClose}
          className="flex items-center gap-2.75 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold text-(--t-text) transition-colors hover:bg-(--t-card-2)"
        >
          <FiUser className="text-(--t-muted) shrink-0 size-4" />
          <span>Mi perfil</span>
        </Link>

        <Link
          href="/dashboard/settings"
          role="menuitem"
          onClick={onClose}
          className="flex items-center gap-2.75 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold text-(--t-text) transition-colors hover:bg-(--t-card-2)"
        >
          <FiSettings className="text-(--t-muted) shrink-0 size-4" />
          <span>Configuración</span>
        </Link>

        <button
          type="button"
          role="menuitem"
          onClick={(e) => {
            triggerThemeTransition(e, toggleTheme);
            onClose();
          }}
          className="w-full flex items-center gap-2.75 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold text-(--t-text) transition-colors text-left cursor-pointer hover:bg-(--t-card-2)"
        >
          {isDark ? (
            <FiSun className="text-(--t-muted) shrink-0 size-4" />
          ) : (
            <FiMoon className="text-(--t-muted) shrink-0 size-4" />
          )}
          <span>{isDark ? "Tema claro" : "Tema oscuro"}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenShortcuts();
          }}
          className="w-full flex items-center gap-2.75 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold text-(--t-text) transition-colors text-left cursor-pointer hover:bg-(--t-card-2)"
        >
          <KeyboardIcon className="text-(--t-muted) shrink-0 size-4" />
          <span>Atajos de teclado</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenHelp();
          }}
          className="w-full flex items-center gap-2.75 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold text-(--t-text) transition-colors text-left cursor-pointer hover:bg-(--t-card-2)"
        >
          <FiHelpCircle className="text-(--t-muted) shrink-0 size-4" />
          <span>Centro de ayuda</span>
        </button>
      </div>

      <div className="my-1.5 border-t border-(--t-line)" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          onLogout();
        }}
        className="w-full flex items-center gap-2.75 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold text-(--t-bad) transition-colors text-left cursor-pointer hover:bg-(--t-bad-soft)"
      >
        <FiLogOut className="shrink-0 size-4" />
        <span>Cerrar sesión</span>
      </button>
    </div>
  );
}
