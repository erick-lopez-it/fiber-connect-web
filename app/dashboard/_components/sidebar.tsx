"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import {
  TbLayoutSidebarLeftCollapse,
  TbLayoutSidebarLeftExpand,
} from "react-icons/tb";
import { useShellBadges } from "@/features/dashboard/context/shell-badges-context";
import { getPermissionIdForHref } from "@/shared/auth/permissions";
import { getRoleLabel } from "@/shared/auth/roles";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { MobileNav } from "./mobile-nav";
import {
  getVisibleNavItems,
  isNavHrefActive,
  isNavSubItemActive,
  type NavItem,
  type NavSubItem,
  navItems,
} from "./nav.config";
import { SidebarNavItem } from "./sidebar-nav-item";

export { getVisibleNavItems, type NavItem, type NavSubItem, navItems };

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (v: boolean) => void;
  isMobileSheetOpen: boolean;
  setIsMobileSheetOpen: (v: boolean) => void;
  onOpenFinder: () => void;
  onOpenHelp: () => void;
}

function SidebarSectionHeading({
  label,
  isCollapsed,
}: {
  label: string;
  isCollapsed: boolean;
}) {
  if (isCollapsed) {
    return <div className="h-px bg-(--t-side-line) mx-2.5 my-1.5" />;
  }
  return (
    <p className="px-3.5 pt-3.5 pb-1 text-[11px] font-bold tracking-[0.08em] uppercase text-(--t-side-faint)">
      {label}
    </p>
  );
}

function SidebarInner({
  isCollapsed,
  setIsCollapsed,
  isMobileSheetOpen,
  setIsMobileSheetOpen,
  onOpenFinder,
  onOpenHelp,
}: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, logout } = useSession();
  const { canAccess } = useRolePermissions();
  const canViewOrders = canAccess(user?.role, "orders");
  const { pendingOrdersTotal } = useShellBadges();
  const [manualToggle, setManualToggle] = useState<Record<string, boolean>>({});

  const visibleNavItems = useMemo(
    () =>
      getVisibleNavItems(user).filter((item) => {
        const permId = getPermissionIdForHref(item.href);
        return !permId || canAccess(user?.role, permId);
      }),
    [user, canAccess],
  );
  const topItems = visibleNavItems.filter((i) => i.group === "top");
  const commercialItems = visibleNavItems.filter(
    (i) => i.group === "commercial",
  );
  const analyticsItems = visibleNavItems.filter((i) => i.group === "analytics");
  const systemItems = visibleNavItems.filter((i) => i.group === "system");

  const badges = useMemo<Record<string, number>>(
    () => ({ "/dashboard/orders": pendingOrdersTotal }),
    [pendingOrdersTotal],
  );

  const isGroupExpanded = (item: NavItem): boolean => {
    if (!item.subItems || isCollapsed) return false;
    if (item.href in manualToggle) return Boolean(manualToggle[item.href]);
    return isNavHrefActive(pathname, item.href);
  };

  const displayName = user?.name || user?.email || "Admin";
  const roleText = user?.role ? getRoleLabel(user.role) : "Administrador";

  const handleLogout = async () => {
    setIsMobileSheetOpen(false);
    try {
      await logout();
      router.replace("/login");
    } catch {}
  };

  const renderNavItem = (item: NavItem) => (
    <SidebarNavItem
      key={item.href}
      item={item}
      isCollapsed={isCollapsed}
      active={isNavHrefActive(pathname, item.href)}
      badge={badges[item.href] ?? 0}
      expanded={isGroupExpanded(item)}
      onToggleGroup={(href, nextExpanded) =>
        setManualToggle((prev) => ({ ...prev, [href]: nextExpanded }))
      }
      isSubItemActive={(parentHref, sub) =>
        isNavSubItemActive(pathname, searchParams, parentHref, sub)
      }
    />
  );

  return (
    <>
      <aside aria-label="Navegación principal" className="t-side gap-2">
        <div
          className={`flex shrink-0 ${
            isCollapsed
              ? "flex-col items-center gap-2 pb-1"
              : "items-center justify-between gap-1.5 min-[1181px]:gap-2 px-0 min-[1181px]:px-1 pb-1"
          }`}
        >
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 min-[1181px]:gap-2.5 min-w-0"
          >
            <Image
              src="/logo_dark.svg"
              alt="Fiber Connect"
              width={34}
              height={34}
              className="size-7 min-[1181px]:size-8.5 object-contain shrink-0"
            />
            {!isCollapsed && (
              <span className="min-w-0">
                <span className="block text-[15px] min-[1181px]:text-[18px] font-bold leading-[1.1] tracking-[-0.02em] text-(--t-side-text) truncate">
                  Fiber Connect
                </span>
                <span className="block text-[10px] min-[1181px]:text-[11px] font-medium text-(--t-side-dim) mt-0.5 truncate">
                  Panel administrativo
                </span>
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={
              isCollapsed ? "Expandir barra lateral" : "Colapsar barra lateral"
            }
            className="fc-side-collapse-btn rounded-full items-center justify-center text-(--t-side-dim) border border-white/10 transition-colors shrink-0 cursor-pointer size-7 min-[1181px]:size-8 hover:text-(--t-side-text) hover:bg-(--t-side-hover)"
          >
            {isCollapsed ? (
              <TbLayoutSidebarLeftExpand className="size-4 min-[1181px]:size-4.5" />
            ) : (
              <TbLayoutSidebarLeftCollapse className="size-4 min-[1181px]:size-4.5" />
            )}
          </button>
        </div>

        <nav className="t-side-nav relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col gap-1 py-1">
          {topItems.map(renderNavItem)}
          <SidebarSectionHeading label="GESTIÓN" isCollapsed={isCollapsed} />
          {commercialItems.map(renderNavItem)}
          <SidebarSectionHeading label="ANÁLISIS" isCollapsed={isCollapsed} />
          {analyticsItems.map(renderNavItem)}
          {systemItems.length > 0 && (
            <>
              <SidebarSectionHeading
                label="SISTEMA"
                isCollapsed={isCollapsed}
              />
              {systemItems.map(renderNavItem)}
            </>
          )}
        </nav>
      </aside>

      <MobileNav
        pathname={pathname}
        searchParams={searchParams}
        userRole={user?.role}
        canAccess={canAccess}
        canViewOrders={canViewOrders}
        visibleNavItems={visibleNavItems}
        badges={badges}
        isMobileSheetOpen={isMobileSheetOpen}
        setIsMobileSheetOpen={setIsMobileSheetOpen}
        displayName={displayName}
        roleText={roleText}
        isSuperAdmin={user?.role === "SUPER_ADMIN"}
        onOpenFinder={onOpenFinder}
        onOpenHelp={onOpenHelp}
        onLogout={handleLogout}
      />
    </>
  );
}

export default function Sidebar(props: SidebarProps) {
  return (
    <Suspense>
      <SidebarInner {...props} />
    </Suspense>
  );
}
