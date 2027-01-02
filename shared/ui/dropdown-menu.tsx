"use client";

import {
  cloneElement,
  createContext,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

type PendingFocus = "first" | "last" | null;

interface DropdownMenuContextValue {
  isOpen: boolean;
  buttonId: string;
  menuId: string;
  buttonRef: RefObject<HTMLButtonElement | null>;
  menuRef: RefObject<HTMLDivElement | null>;
  setButtonId: (id: string) => void;
  toggle: () => void;
  openWithFocus: (target: Exclude<PendingFocus, null>) => void;
  close: (restoreFocus?: boolean) => void;
  consumePendingFocus: () => PendingFocus;
}

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(
  null,
);

function useDropdownMenuContext(): DropdownMenuContextValue {
  const ctx = use(DropdownMenuContext);
  if (!ctx) {
    throw new Error("DropdownMenu components must be used within DropdownMenu");
  }
  return ctx;
}

function getFocusableMenuItems(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([disabled]):not([aria-disabled="true"])',
    ),
  );
}

export interface DropdownMenuProps {
  className?: string;
  children: ReactNode;
}

export function DropdownMenu({ className, children }: DropdownMenuProps) {
  const generatedButtonId = useId();
  const menuId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [customButtonId, setCustomButtonId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<PendingFocus>(null);

  const close = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    pendingFocusRef.current = null;
    if (restoreFocus) {
      queueMicrotask(() => {
        buttonRef.current?.focus();
      });
    }
  }, []);

  const toggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const openWithFocus = useCallback((target: Exclude<PendingFocus, null>) => {
    pendingFocusRef.current = target;
    setIsOpen(true);
  }, []);

  const consumePendingFocus = useCallback((): PendingFocus => {
    const current = pendingFocusRef.current;
    pendingFocusRef.current = null;
    return current;
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | globalThis.MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        !containerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        close(false);
      }
    };

    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleDocumentKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleDocumentKeyDown);
    };
  }, [isOpen, close]);

  const value = useMemo<DropdownMenuContextValue>(
    () => ({
      isOpen,
      buttonId: customButtonId ?? generatedButtonId,
      menuId,
      buttonRef,
      menuRef,
      setButtonId: setCustomButtonId,
      toggle,
      openWithFocus,
      close,
      consumePendingFocus,
    }),
    [
      isOpen,
      customButtonId,
      generatedButtonId,
      menuId,
      toggle,
      openWithFocus,
      close,
      consumePendingFocus,
    ],
  );

  return (
    <DropdownMenuContext value={value}>
      <div ref={containerRef} className={className}>
        {children}
      </div>
    </DropdownMenuContext>
  );
}

export interface DropdownMenuButtonProps {
  id?: string;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  children: ReactNode;
}

export function DropdownMenuButton({
  id,
  className,
  ariaLabel,
  disabled = false,
  children,
}: DropdownMenuButtonProps) {
  const {
    isOpen,
    buttonId,
    menuId,
    buttonRef,
    setButtonId,
    toggle,
    openWithFocus,
    close,
  } = useDropdownMenuContext();

  useEffect(() => {
    if (id) setButtonId(id);
  }, [id, setButtonId]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openWithFocus("first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openWithFocus("last");
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      close(true);
    }
  };

  return (
    <button
      ref={buttonRef}
      id={id ?? buttonId}
      type="button"
      disabled={disabled}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      aria-controls={isOpen ? menuId : undefined}
      aria-label={ariaLabel}
      onClick={() => {
        if (!disabled) toggle();
      }}
      onKeyDown={handleKeyDown}
      className={className}
    >
      {children}
    </button>
  );
}

export interface DropdownMenuItemsProps {
  className?: string;
  align?: "left" | "right";
  children: ReactNode;
}

export function DropdownMenuItems({
  className,
  align,
  children,
}: DropdownMenuItemsProps) {
  const {
    isOpen,
    buttonId,
    menuId,
    buttonRef,
    menuRef,
    close,
    consumePendingFocus,
  } = useDropdownMenuContext();

  const [pos, setPos] = useState<{
    top: number;
    left: number;
    maxHeight: number;
    ready: boolean;
  }>({ top: 0, left: 0, maxHeight: 360, ready: false });

  useLayoutEffect(() => {
    if (!isOpen) {
      setPos((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    const updatePosition = () => {
      const btn = buttonRef.current;
      const menu = menuRef.current;
      if (!btn || !menu) return;

      const pad = 12;
      const gap = 8;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const btnRect = btn.getBoundingClientRect();

      if (btnRect.bottom < 0 || btnRect.top > vh) {
        close(false);
        return;
      }

      const menuRect = menu.getBoundingClientRect();
      const maxHeight = Math.max(140, vh - pad * 2);
      const menuW = Math.min(
        menuRect.width || 256,
        Math.max(160, vw - pad * 2),
      );
      const menuH = Math.min(menuRect.height || 180, maxHeight);

      const preferLeft = align
        ? align === "left"
        : Boolean(className?.includes("left-0"));

      let left = preferLeft ? btnRect.left : btnRect.right - menuW;
      if (left + menuW > vw - pad) left = vw - pad - menuW;
      if (left < pad) left = pad;

      const spaceBelow = vh - btnRect.bottom - pad;
      const spaceAbove = btnRect.top - pad;
      const openUp = spaceBelow < menuH + gap && spaceAbove > spaceBelow;
      let top = openUp ? btnRect.top - menuH - gap : btnRect.bottom + gap;
      if (top + menuH > vh - pad) top = vh - pad - menuH;
      if (top < pad) top = pad;

      setPos({ top, left, maxHeight, ready: true });
    };

    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, {
      capture: true,
      passive: true,
    });

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, align, className, buttonRef, menuRef, close]);

  useEffect(() => {
    if (!isOpen) return;
    const pending = consumePendingFocus();
    if (!pending) return;
    const items = getFocusableMenuItems(menuRef.current);
    if (items.length === 0) return;
    const target = pending === "last" ? items[items.length - 1] : items[0];
    target?.focus();
  }, [isOpen, menuRef, consumePendingFocus]);

  if (!isOpen || typeof document === "undefined") return null;

  const portalTarget =
    buttonRef.current?.closest<HTMLElement>(".fc-dashboard") ?? document.body;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = getFocusableMenuItems(menuRef.current);
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        const nextIndex =
          currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
        items[nextIndex]?.focus();
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        const prevIndex =
          currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
        items[prevIndex]?.focus();
        break;
      }
      case "Home": {
        event.preventDefault();
        items[0]?.focus();
        break;
      }
      case "End": {
        event.preventDefault();
        items[items.length - 1]?.focus();
        break;
      }
      case "Escape": {
        event.preventDefault();
        close(true);
        break;
      }
      case "Tab": {
        close(false);
        break;
      }
    }
  };

  return createPortal(
    <div
      ref={menuRef}
      id={menuId}
      role="menu"
      aria-labelledby={buttonId}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      className={className}
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        right: "auto",
        bottom: "auto",
        margin: 0,
        zIndex: 80,
        maxWidth: "calc(100vw - 24px)",
        maxHeight: pos.maxHeight,
        overflowY: "auto",
        visibility: pos.ready ? "visible" : "hidden",
      }}
    >
      {children}
    </div>,
    portalTarget,
  );
}

interface MenuItemChildProps {
  role?: string;
  tabIndex?: number;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface DropdownMenuItemProps {
  children: ReactElement<MenuItemChildProps>;
}

export function DropdownMenuItem({ children }: DropdownMenuItemProps) {
  const { close } = useDropdownMenuContext();

  if (!isValidElement(children)) {
    return children;
  }

  const childOnClick = children.props.onClick;

  return cloneElement(children, {
    role: "menuitem",
    tabIndex: -1,
    onClick: (event: MouseEvent<HTMLElement>) => {
      childOnClick?.(event);
      close(false);
    },
  });
}
