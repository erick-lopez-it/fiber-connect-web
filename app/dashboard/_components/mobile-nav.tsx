"use client";

import gsap from "gsap";
import Link from "next/link";
import { type ComponentType, useEffect, useLayoutEffect, useRef } from "react";
import { FaClipboardList } from "react-icons/fa";
import {
  FiHelpCircle,
  FiHome,
  FiLogOut,
  FiMoreHorizontal,
  FiPackage,
  FiPlus,
  FiSearch,
  FiSettings,
  FiUser,
  FiUserCheck,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useShellBadges } from "@/features/dashboard/context/shell-badges-context";
import type { UserRole } from "@/shared/auth/auth.types";
import type { PermissionModuleId } from "@/shared/auth/permissions";
import ModalDialog from "@/shared/ui/modal-dialog";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";
import {
  isNavHrefActive,
  isNavSubItemActive,
  type NavItem,
} from "./nav.config";

interface MobileNavProps {
  pathname: string;
  searchParams: { get: (key: string) => string | null };
  userRole: UserRole | undefined;
  canAccess: (role: UserRole | undefined, id: PermissionModuleId) => boolean;
  canViewOrders: boolean;
  visibleNavItems: NavItem[];
  badges: Record<string, number>;
  isMobileSheetOpen: boolean;
  setIsMobileSheetOpen: (v: boolean) => void;
  displayName: string;
  roleText: string;
  isSuperAdmin: boolean;
  onOpenFinder: () => void;
  onOpenHelp: () => void;
  onLogout: () => Promise<void>;
}

interface MenuGridTile {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  active: boolean;
  badge: number;
}

interface ActiveSubNav {
  label: string;
  icon: ComponentType<{ className?: string }>;
  items: Array<{ label: string; href: string; active: boolean }>;
}

export function MobileNav({
  pathname,
  searchParams,
  userRole,
  canAccess,
  canViewOrders,
  visibleNavItems,
  badges,
  isMobileSheetOpen,
  setIsMobileSheetOpen,
  displayName,
  roleText,
  isSuperAdmin,
  onOpenFinder,
  onOpenHelp,
  onLogout,
}: MobileNavProps) {
  const { pendingOrdersTotal: pendingOrdersCount } = useShellBadges();
  const sheetRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!isMobileSheetOpen || !el || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el,
      { y: 36, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.28,
        ease: "expo.out",
        clearProps: "transform",
      },
    );
    return () => {
      tween.kill();
    };
  }, [isMobileSheetOpen]);

  useEffect(() => {
    if (!isMobileSheetOpen) return;
    const mq = window.matchMedia("(max-width: 760px)");
    const handleChange = () => {
      if (!mq.matches) {
        setIsMobileSheetOpen(false);
      }
    };
    handleChange();
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [isMobileSheetOpen, setIsMobileSheetOpen]);

  const closeSheet = () => setIsMobileSheetOpen(false);

  const canViewDashboard = canAccess(userRole, "dashboard");
  const canViewQuotes = canAccess(userRole, "quotes");
  const canViewProducts = canAccess(userRole, "products");
  const canViewServices = canAccess(userRole, "services");
  const canViewCustomers = canAccess(userRole, "customers_whatsapp");
  const canViewUsers = isSuperAdmin && canAccess(userRole, "users");
  const canViewData =
    canViewProducts || canViewServices || canViewOrders || canViewCustomers;

  const isOrdersActive =
    canViewOrders && pathname.startsWith("/dashboard/orders");
  const isPrimaryRouteActive =
    (canViewDashboard && pathname === "/dashboard") ||
    isOrdersActive ||
    (canViewProducts && pathname.startsWith("/dashboard/products")) ||
    (canViewCustomers && pathname.startsWith("/dashboard/customers"));
  const isSecondaryRouteActive = !isPrimaryRouteActive;

  const currentTab = searchParams.get("tab");

  const activeNavWithSubs = visibleNavItems.find(
    (item) =>
      item.subItems &&
      item.subItems.length > 0 &&
      isNavHrefActive(pathname, item.href),
  );

  let activeSubNav: ActiveSubNav | null = null;
  if (activeNavWithSubs?.subItems) {
    activeSubNav = {
      label: activeNavWithSubs.label,
      icon: activeNavWithSubs.icon,
      items: activeNavWithSubs.subItems.map((sub) => ({
        label: sub.label,
        href: sub.href,
        active: isNavSubItemActive(
          pathname,
          searchParams,
          activeNavWithSubs.href,
          sub,
        ),
      })),
    };
  } else if (pathname.startsWith("/dashboard/settings")) {
    const settingsTabs: Array<{
      label: string;
      href: string;
      active: boolean;
    }> = [
      {
        label: "Empresa",
        href: "/dashboard/settings",
        active: !currentTab || currentTab === "company",
      },
      {
        label: "Perfil",
        href: "/dashboard/settings?tab=profile",
        active: currentTab === "profile",
      },
    ];
    if (canViewUsers) {
      settingsTabs.push({
        label: "Usuarios",
        href: "/dashboard/settings?tab=team",
        active: currentTab === "team",
      });
    }
    settingsTabs.push({
      label: "Apariencia",
      href: "/dashboard/settings?tab=appearance",
      active: currentTab === "appearance",
    });
    if (canViewData) {
      settingsTabs.push({
        label: "Datos",
        href: "/dashboard/settings?tab=data",
        active: currentTab === "data",
      });
    }
    activeSubNav = {
      label: "Configuración",
      icon: FiSettings,
      items: settingsTabs,
    };
  }

  const menuTiles: MenuGridTile[] = visibleNavItems.map((item) => ({
    href: item.href,
    label: item.label,
    icon: item.icon,
    active: isNavHrefActive(pathname, item.href),
    badge: badges[item.href] ?? 0,
  }));

  menuTiles.push({
    href: "/dashboard/settings",
    label: "Configuración",
    icon: FiSettings,
    active:
      (pathname.startsWith("/dashboard/settings") && currentTab !== "team") ||
      pathname.startsWith("/dashboard/profile"),
    badge: 0,
  });

  if (canViewUsers) {
    menuTiles.push({
      href: "/dashboard/settings?tab=team",
      label: "Usuarios",
      icon: FiUsers,
      active:
        pathname === "/dashboard/users" ||
        (pathname.startsWith("/dashboard/settings") && currentTab === "team"),
      badge: 0,
    });
  }

  const HereIcon = activeSubNav?.icon;

  return (
    <>
      <nav aria-label="Navegación móvil" className="fc-tabbar">
        {canViewDashboard && (
          <Link
            href="/dashboard"
            className="fc-tabbar-item"
            aria-label="Resumen"
            aria-current={pathname === "/dashboard" ? "page" : undefined}
          >
            <FiHome className="size-5.5" aria-hidden="true" />
            <span className="sr-only">Resumen</span>
          </Link>
        )}

        {canViewOrders && (
          <Link
            href="/dashboard/orders"
            className="fc-tabbar-item"
            aria-label={
              pendingOrdersCount > 0
                ? `Órdenes (${pendingOrdersCount} pendientes)`
                : "Órdenes"
            }
            aria-current={isOrdersActive ? "page" : undefined}
          >
            <span className="relative inline-flex items-center justify-center">
              <FaClipboardList className="size-5" aria-hidden="true" />
              {pendingOrdersCount > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-1.5 -right-2.5 min-w-4.25 h-4.25 px-1 rounded-full text-[10px] font-bold inline-flex items-center justify-center leading-none ${
                    isOrdersActive
                      ? "bg-(--t-side) text-(--t-side-accent) ring-2 ring-(--t-side-accent)"
                      : "bg-(--t-side-accent) text-(--t-on-side-accent) ring-2 ring-(--t-side)"
                  }`}
                >
                  {pendingOrdersCount > 99 ? "99+" : pendingOrdersCount}
                </span>
              )}
            </span>
            <span className="sr-only">
              Órdenes
              {pendingOrdersCount > 0
                ? ` (${pendingOrdersCount} pendientes)`
                : ""}
            </span>
          </Link>
        )}

        {canViewProducts && (
          <Link
            href="/dashboard/products"
            className="fc-tabbar-item"
            aria-label="Productos"
            aria-current={
              pathname.startsWith("/dashboard/products") ? "page" : undefined
            }
          >
            <FiPackage className="size-5.5" aria-hidden="true" />
            <span className="sr-only">Productos</span>
          </Link>
        )}

        {canViewCustomers && (
          <Link
            href="/dashboard/customers"
            className="fc-tabbar-item"
            aria-label="Clientes"
            aria-current={
              pathname.startsWith("/dashboard/customers") ? "page" : undefined
            }
          >
            <FiUserCheck className="size-5.5" aria-hidden="true" />
            <span className="sr-only">Clientes</span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => setIsMobileSheetOpen(!isMobileSheetOpen)}
          aria-haspopup="dialog"
          aria-expanded={isMobileSheetOpen}
          aria-label="Menú"
          data-active={
            isMobileSheetOpen || isSecondaryRouteActive ? "true" : undefined
          }
          className="fc-tabbar-item"
        >
          <FiMoreHorizontal className="size-5.5" aria-hidden="true" />
          <span className="sr-only">Menú</span>
        </button>
      </nav>

      <ModalDialog
        isOpen={isMobileSheetOpen}
        onClose={closeSheet}
        variant="sheet"
        ariaLabelledBy="fc-mobile-menu-title"
        className="max-h-[92dvh]!"
      >
        <div ref={sheetRef} className="fc-more-sheet">
          <div aria-hidden="true" className="fc-more-grip" />

          <div className="fc-more-head">
            <div className="min-w-0">
              <h1
                id="fc-mobile-menu-title"
                className="text-[17px] font-bold leading-tight text-(--t-text)"
              >
                Menú
              </h1>
              <p className="text-[12px] text-(--t-muted) truncate mt-0.5">
                {displayName} · {roleText}
              </p>
            </div>
            <button
              type="button"
              onClick={closeSheet}
              className="size-8 rounded-full inline-flex items-center justify-center text-(--t-muted) transition-colors shrink-0 cursor-pointer hover:text-(--t-text) hover:bg-(--t-card-2)"
              aria-label="Cerrar menú"
            >
              <FiX className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="fc-more-body">
            {activeSubNav && HereIcon && (
              <section
                aria-label={`Subsecciones de ${activeSubNav.label}`}
                className="fc-more-here"
              >
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-(--t-muted)">
                  <HereIcon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{activeSubNav.label}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeSubNav.items.map((sub) => (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      onClick={closeSheet}
                      aria-current={sub.active ? "page" : undefined}
                      className="fc-more-subpill"
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <nav aria-label="Todas las secciones" className="fc-more-grid">
              {menuTiles.map(({ href, label, icon: Icon, active, badge }) => (
                <Link
                  key={href}
                  href={href}
                  prefetch={href === "/dashboard/audit" ? false : undefined}
                  onClick={closeSheet}
                  aria-current={active ? "page" : undefined}
                  className="fc-more-tile"
                >
                  <span className="fc-more-tile-disc" aria-hidden="true">
                    <Icon className="size-3.5" />
                  </span>
                  <span className="truncate flex-1 min-w-0">{label}</span>
                  {badge > 0 && (
                    <span
                      className={`min-w-4.5 h-4.5 px-1 rounded-full text-[10.5px] font-bold inline-flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-black/15 text-(--t-on-side-accent)"
                          : "bg-(--t-side-accent) text-(--t-on-side-accent)"
                      }`}
                    >
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </Link>
              ))}
            </nav>

            <div className="fc-more-foot">
              {canViewQuotes ? (
                <Link
                  href="/dashboard/quotes?new=1"
                  onClick={closeSheet}
                  className="t-btn-primary h-10 flex-1 min-w-0 text-[13px]"
                >
                  <FiPlus aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">Nuevo presupuesto</span>
                </Link>
              ) : canViewOrders ? (
                <Link
                  href="/dashboard/orders?view=bench"
                  onClick={closeSheet}
                  className="t-btn-primary h-10 flex-1 min-w-0 text-[13px]"
                >
                  <FaClipboardList
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span className="truncate">Tablero de órdenes</span>
                </Link>
              ) : (
                <Link
                  href="/dashboard/profile"
                  onClick={closeSheet}
                  className="t-btn-primary h-10 flex-1 min-w-0 text-[13px]"
                >
                  <FiUser aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">Mi perfil</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  closeSheet();
                  onOpenFinder();
                }}
                className="fc-more-iconbtn"
                aria-label="Buscar"
              >
                <FiSearch className="size-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  closeSheet();
                  onOpenHelp();
                }}
                className="fc-more-iconbtn"
                aria-label="Centro de ayuda"
              >
                <FiHelpCircle className="size-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => void onLogout()}
                className="fc-more-iconbtn text-(--t-bad)"
                aria-label="Cerrar sesión"
              >
                <FiLogOut className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
