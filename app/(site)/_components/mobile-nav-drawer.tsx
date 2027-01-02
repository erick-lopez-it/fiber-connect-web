"use client";

import Link from "next/link";
import {
  type CSSProperties,
  type MouseEvent,
  type MutableRefObject,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import type { HeaderNavItem, SectionId } from "./hooks/use-header-scroll-spy";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function MobileNavBackdrop({
  isOpen,
  backdropRef,
  onClose,
}: {
  isOpen: boolean;
  backdropRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  if (!isOpen) return null;
  return (
    <button
      ref={backdropRef}
      type="button"
      tabIndex={-1}
      aria-label="Cerrar menú al tocar fuera"
      onClick={onClose}
      className="fixed inset-0 z-130 border-0 bg-black/30 backdrop-blur-[2px] lg:hidden"
    />
  );
}

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  reducedMotion: boolean;
  isHome: boolean;
  navItems: readonly HeaderNavItem[];
  isScrollActive: (id: SectionId) => boolean;
  isExternalActive: (href: string) => boolean;
  onScrollClick: (e: MouseEvent<HTMLAnchorElement>, id: SectionId) => void;
  headerRef: RefObject<HTMLElement | null>;
  backdropRef: RefObject<HTMLButtonElement | null>;
  mobileMenuBtnRef: RefObject<HTMLButtonElement | null>;
  skipRestoreFocusRef: MutableRefObject<boolean>;
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  reducedMotion,
  isHome,
  navItems,
  isScrollActive,
  isExternalActive,
  onScrollClick,
  headerRef,
  backdropRef,
  mobileMenuBtnRef,
  skipRestoreFocusRef,
}: MobileNavDrawerProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const mobileNavRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
      setIsClosing(false);
      return;
    }
    if (!isMounted) return;

    setIsClosing(true);
    const timeout = window.setTimeout(
      () => {
        setIsMounted(false);
        setIsClosing(false);
      },
      reducedMotion ? 0 : 220,
    );
    return () => window.clearTimeout(timeout);
  }, [isOpen, isMounted, reducedMotion]);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        const shouldRestore = !skipRestoreFocusRef.current;
        skipRestoreFocusRef.current = false;
        if (shouldRestore) {
          const target = previousFocusRef.current?.isConnected
            ? previousFocusRef.current
            : mobileMenuBtnRef.current;
          target?.focus();
        }
        previousFocusRef.current = null;
      }
      return;
    }

    wasOpenRef.current = true;
    skipRestoreFocusRef.current = false;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : mobileMenuBtnRef.current;

    const headerEl = headerRef.current;
    const backdropEl = backdropRef.current;
    const parentEl = headerEl?.parentElement ?? document.body;
    const inertElements: HTMLElement[] = [];

    for (const child of Array.from(parentEl.children)) {
      if (
        !(child instanceof HTMLElement) ||
        child === headerEl ||
        child === backdropEl ||
        child.tagName === "SCRIPT" ||
        child.tagName === "STYLE" ||
        child.inert
      ) {
        continue;
      }
      child.inert = true;
      inertElements.push(child);
    }

    const focusFirstMenuLink = window.requestAnimationFrame(() => {
      mobileNavRef.current
        ?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
        ?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !headerEl) return;

      const focusable = Array.from(
        headerEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (el) =>
          el.offsetParent !== null &&
          !el.closest("[inert]") &&
          window.getComputedStyle(el).visibility !== "hidden",
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !headerEl.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !headerEl.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleBreakpoint = (event: MediaQueryListEvent) => {
      if (event.matches) {
        skipRestoreFocusRef.current = true;
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    desktopQuery.addEventListener("change", handleBreakpoint);
    return () => {
      window.cancelAnimationFrame(focusFirstMenuLink);
      window.removeEventListener("keydown", handleKeyDown);
      desktopQuery.removeEventListener("change", handleBreakpoint);
      for (const el of inertElements) el.inert = false;
    };
  }, [
    isOpen,
    onClose,
    headerRef,
    backdropRef,
    mobileMenuBtnRef,
    skipRestoreFocusRef,
  ]);

  if (!isMounted) return null;

  return (
    <nav
      ref={mobileNavRef}
      id="mobile-nav-panel"
      aria-label="Navegación móvil"
      aria-hidden={isClosing || undefined}
      data-lenis-prevent
      data-state={isClosing ? "closed" : "open"}
      inert={isClosing || undefined}
      className={`floating-header-dropdown mt-2 w-full max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-[28px] bg-(--background-secondary) p-2 shadow-[0_28px_50px_-26px_rgba(17,24,39,0.38)] ring-1 ring-(--border-color) dark:shadow-[0_28px_50px_-26px_rgba(0,0,0,0.75)] lg:hidden ${
        isClosing ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      <ul className="flex flex-col">
        {navItems.map((item, index) => {
          const active =
            item.type === "scroll"
              ? isScrollActive(item.id)
              : isExternalActive(item.href);

          return (
            <li
              key={item.href}
              className="floating-menu-item"
              style={{ "--menu-index": index } as CSSProperties}
            >
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                prefetch={item.href === "/productos" ? "navigation" : undefined}
                onClick={(e) => {
                  skipRestoreFocusRef.current = true;
                  if (item.type === "scroll" && isHome) {
                    onScrollClick(e, item.id);
                  } else {
                    onClose();
                  }
                }}
                className={`flex min-h-13 items-center rounded-2xl px-4 font-display text-[1.55rem] font-semibold tracking-tight transition-colors ${
                  active
                    ? "bg-blue-500/10 text-(--primary) dark:bg-blue-500/15"
                    : "text-(--text) hover:bg-black/5 dark:hover:bg-white/7"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
