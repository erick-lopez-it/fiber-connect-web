"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { CgMenuRightAlt } from "react-icons/cg";
import { FiX } from "react-icons/fi";
import { TbShoppingCart } from "react-icons/tb";
import { useCart } from "@/features/cart/hooks/use-cart";
import { useReducedMotion } from "@/shared/hooks/use-reduced-motion";
import ThemeToggle from "@/shared/ui/theme-toggle";
import {
  HEADER_NAV_ITEMS,
  type SectionId,
  useHeaderScrollSpy,
} from "./hooks/use-header-scroll-spy";
import { MobileNavBackdrop, MobileNavDrawer } from "./mobile-nav-drawer";

const CartModal = dynamic(
  () => import("@/features/cart/components/cart-modal"),
  { ssr: false },
);

const ProductOrderModal = dynamic(
  () => import("@/features/orders/components/product-order-modal"),
  { ssr: false },
);

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hasLoadedCart, setHasLoadedCart] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLButtonElement>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const skipRestoreFocusRef = useRef(false);
  const itemCount = useCart((state) =>
    state.lines.reduce((count, line) => count + line.quantity, 0),
  );
  const reducedMotion = useReducedMotion();
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  const {
    isHome,
    isScrolled,
    activePill,
    scrollToSection,
    isScrollActive,
    isExternalActive,
    registerNavItem,
  } = useHeaderScrollSpy(pathname, reducedMotion);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      skipRestoreFocusRef.current = true;
      setIsMobileMenuOpen(false);
    }
  }, [pathname]);

  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);

  const handleScrollClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>, sectionId: SectionId) => {
      if (!isHome) return;
      e.preventDefault();
      setIsMobileMenuOpen(false);
      scrollToSection(sectionId);
    },
    [isHome, scrollToSection],
  );

  const navBarClass =
    isScrolled || isMobileMenuOpen
      ? "floating-header floating-header--scrolled"
      : "floating-header";

  return (
    <>
      <MobileNavBackdrop
        isOpen={isMobileMenuOpen}
        backdropRef={backdropRef}
        onClose={closeMobileMenu}
      />

      <header ref={headerRef} className="floating-header-wrapper">
        <div className={`${navBarClass} floating-header-enter`}>
          <Link
            href="/"
            onClick={(e) => {
              if (isHome) handleScrollClick(e, "inicio");
              else setIsMobileMenuOpen(false);
            }}
            className="floating-header-logo"
          >
            <Image
              src="/logo.svg"
              alt="Fiber Connect Logo"
              width={40}
              height={40}
              className="size-8 lg:size-9 object-contain shrink-0 dark:hidden"
            />
            <Image
              src="/logo_dark.svg"
              alt="Fiber Connect Logo"
              width={40}
              height={40}
              className="hidden size-8 lg:size-9 object-contain shrink-0 dark:block"
            />
            <span className="text-[15px] sm:text-[17px] lg:text-lg font-bold tracking-tight">
              Fiber Connect
            </span>
          </Link>

          <nav
            aria-label="Secciones principales"
            className="floating-nav relative"
          >
            <span
              aria-hidden="true"
              style={
                activePill
                  ? {
                      width: `${activePill.width}px`,
                      transform: `translate3d(${activePill.left}px, 0, 0)`,
                    }
                  : undefined
              }
              className={`pointer-events-none absolute inset-y-1 left-0 z-0 rounded-full bg-(--text) ${
                activePill?.animate
                  ? "transition-[transform,width,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  : ""
              } ${activePill ? "opacity-100" : "opacity-0"}`}
            />

            {HEADER_NAV_ITEMS.map((item) => {
              const active =
                item.type === "scroll"
                  ? isScrollActive(item.id)
                  : isExternalActive(item.href);
              return (
                <Link
                  key={item.href}
                  ref={(el) => registerNavItem(item.href, el)}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  prefetch={
                    item.href === "/productos" ? "navigation" : undefined
                  }
                  onClick={(e) => {
                    if (item.type === "scroll" && isHome) {
                      handleScrollClick(e, item.id);
                    }
                  }}
                  className={`relative z-10 inline-flex h-10 items-center rounded-full px-4 text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                    active
                      ? "text-(--background-secondary)"
                      : "text-(--text-nav) hover:text-(--text) hover:bg-black/6 dark:hover:bg-white/8"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggle id="site-theme-toggle" className="header-theme-btn" />

            <button
              type="button"
              onClick={() => {
                skipRestoreFocusRef.current = true;
                setIsMobileMenuOpen(false);
                setHasLoadedCart(true);
                setIsCartOpen(true);
              }}
              className="header-cart-btn"
              aria-label={
                itemCount > 0
                  ? `Abrir carrito, ${itemCount} productos seleccionados`
                  : "Abrir carrito de compras"
              }
            >
              <TbShoppingCart size={20} aria-hidden="true" />
              <span className="relative grid h-6 min-w-6 place-items-center overflow-hidden rounded-full bg-(--background-secondary) px-1.5 text-xs font-semibold leading-none tabular-nums text-(--text)">
                <span className="inline-block">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              </span>
            </button>

            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              className="header-mobile-btn"
              aria-label={
                isMobileMenuOpen
                  ? "Cerrar menú de navegación"
                  : "Abrir menú de navegación"
              }
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-panel"
            >
              {isMobileMenuOpen ? (
                <FiX size={20} aria-hidden="true" />
              ) : (
                <CgMenuRightAlt size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <MobileNavDrawer
          isOpen={isMobileMenuOpen}
          onClose={closeMobileMenu}
          reducedMotion={reducedMotion}
          isHome={isHome}
          navItems={HEADER_NAV_ITEMS}
          isScrollActive={isScrollActive}
          isExternalActive={isExternalActive}
          onScrollClick={handleScrollClick}
          headerRef={headerRef}
          backdropRef={backdropRef}
          mobileMenuBtnRef={mobileMenuBtnRef}
          skipRestoreFocusRef={skipRestoreFocusRef}
        />
      </header>

      {hasLoadedCart && (
        <CartModal
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          onOpen={() => {
            setHasLoadedCart(true);
            setIsCartOpen(true);
          }}
          renderCheckout={(checkoutProps) => (
            <ProductOrderModal {...checkoutProps} />
          )}
        />
      )}
    </>
  );
}
