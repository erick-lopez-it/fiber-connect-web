"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FiBell, FiChevronDown, FiSearch, FiSettings } from "react-icons/fi";
import AccountPopoverMenu from "@/app/dashboard/_components/account-menu";
import { useSystemNotifications } from "@/features/dashboard/hooks/use-system-notifications";
import { useUserAvatar } from "@/features/profile/hooks/use-user-avatar";
import { useSession } from "@/shared/auth/session-context";
import ThemeToggle from "@/shared/ui/theme-toggle";
import { getInitials } from "@/shared/utils/formatters";

interface HeaderProps {
  onOpenFinder: () => void;
  onOpenShortcuts: () => void;
  onOpenHelp: () => void;
}

const SECTION_TITLES: ReadonlyArray<readonly [string, string]> = [
  ["/dashboard/orders", "Órdenes"],
  ["/dashboard/quotes", "Presupuestos"],
  ["/dashboard/schedule", "Agenda"],
  ["/dashboard/products", "Productos"],
  ["/dashboard/services", "Servicios"],
  ["/dashboard/customers", "Clientes"],
  ["/dashboard/whatsapp", "WhatsApp"],
  ["/dashboard/contact", "Mensajes"],
  ["/dashboard/reports", "Reportes"],
  ["/dashboard/datasets", "Datasets"],
  ["/dashboard/imports", "Importaciones"],
  ["/dashboard/settings", "Configuración"],
  ["/dashboard/profile", "Perfil"],
  ["/dashboard/users", "Usuarios"],
  ["/dashboard/custom-fields", "Campos"],
  ["/dashboard/webhooks", "Webhooks"],
  ["/dashboard/audit", "Auditoría"],
];

function getSectionTitle(pathname: string): string {
  if (pathname === "/dashboard") return "Resumen";
  for (const [prefix, title] of SECTION_TITLES) {
    if (pathname.startsWith(prefix)) return title;
  }
  return "Fiber Connect";
}

export default function Header({
  onOpenFinder,
  onOpenShortcuts,
  onOpenHelp,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useSession();
  const { avatarUrl } = useUserAvatar(user?.id);
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useSystemNotifications();

  const [showNotifications, setShowNotifications] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showNotifications) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!notificationsRef.current?.contains(target)) {
        setShowNotifications(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowNotifications(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showNotifications]);

  const displayName = user?.name || user?.email || "Admin";
  const initials = getInitials(user?.name, user?.email);
  const sectionTitle = getSectionTitle(pathname);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/login");
    } catch {}
  };

  return (
    <header className="fc-top">
      <Link
        href="/dashboard"
        className="fc-top-mark"
        aria-label="Fiber Connect, resumen"
      >
        <Image
          src="/logo_dark.svg"
          alt=""
          width={30}
          height={30}
          className="size-7.5 object-contain"
        />
      </Link>

      <span className="fc-top-name" aria-hidden="true">
        {sectionTitle}
      </span>

      <div className="fc-top-me-wrap">
        <button
          type="button"
          data-account-trigger
          aria-haspopup="menu"
          aria-expanded={accountOpen}
          aria-label={`${displayName}, menú de cuenta`}
          onClick={() => {
            setShowNotifications(false);
            setAccountOpen((v) => !v);
          }}
          className="fc-top-me"
        >
          <span className="fc-top-me-av" aria-hidden="true">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt=""
                width={42}
                height={42}
                unoptimized={avatarUrl.startsWith("data:")}
                className="size-full object-cover"
              />
            ) : (
              initials
            )}
          </span>
          <span className="fc-top-me-name">{displayName}</span>
          <FiChevronDown className="fc-top-me-chev" aria-hidden="true" />
        </button>

        <AccountPopoverMenu
          isOpen={accountOpen}
          onClose={() => setAccountOpen(false)}
          userName={displayName}
          onOpenShortcuts={onOpenShortcuts}
          onOpenHelp={onOpenHelp}
          onLogout={() => void handleLogout()}
          placement="header-left"
        />
      </div>

      <div className="fc-top-tools">
        <button
          type="button"
          onClick={onOpenFinder}
          aria-keyshortcuts="Meta+K"
          aria-haspopup="dialog"
          className="fc-tsearch"
        >
          <FiSearch
            className="size-4.5 text-(--t-text) shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">Buscar…</span>
        </button>

        <button
          type="button"
          onClick={onOpenFinder}
          aria-label="Buscar"
          aria-haspopup="dialog"
          className="fc-tbtn fc-tbtn-mobile-only"
        >
          <FiSearch className="size-4.5" aria-hidden="true" />
        </button>

        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            id="header-notifications-btn"
            onClick={() => {
              setAccountOpen(false);
              setShowNotifications((v) => !v);
            }}
            className="fc-tbtn"
            aria-label={
              unreadCount > 0
                ? `Notificaciones, ${unreadCount} sin leer`
                : "Notificaciones"
            }
            aria-haspopup="dialog"
            aria-expanded={showNotifications}
          >
            <FiBell className="size-4.5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="fc-tbtn-n" aria-hidden="true">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              role="dialog"
              aria-label="Notificaciones"
              className="fixed top-[calc(env(safe-area-inset-top)+70px)] inset-x-3 w-auto min-[761px]:inset-x-auto min-[761px]:absolute min-[761px]:top-full min-[761px]:right-0 min-[761px]:mt-2 min-[761px]:w-96 rounded-[22px] bg-(--t-raised) text-(--t-text) shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] max-h-96 overflow-y-auto z-50"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-(--t-line)">
                <div className="flex items-center gap-2">
                  <h3 className="text-[14px] font-semibold text-(--t-text)">
                    Notificaciones
                  </h3>
                  {unreadCount > 0 && (
                    <span className="t-pill t-pill-neutral h-5 px-2 text-[11px]">
                      {unreadCount}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="t-link text-[12px]"
                  >
                    Marcar leídas
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-[13px] text-(--t-muted)">
                  Sin notificaciones pendientes
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {notifications.slice(0, 10).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markAsRead(n.id);
                        setShowNotifications(false);
                        if (n.link) router.push(n.link);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                        !n.read
                          ? "fc-notif-unread bg-(--t-card-2) hover:bg-(--t-well)"
                          : "hover:bg-(--t-card-2)"
                      }`}
                    >
                      <p className="text-[13px] font-semibold text-(--t-text) leading-snug">
                        {n.title}
                      </p>
                      <p className="text-(--t-muted) mt-0.5 text-xs/relaxed">
                        {n.message}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <ThemeToggle
          id="header-theme-toggle"
          className="fc-tbtn fc-tbtn-theme"
        />

        <Link
          href="/dashboard/settings"
          aria-label="Configuración y apariencia"
          aria-current={
            pathname.startsWith("/dashboard/settings") ? "page" : undefined
          }
          className="fc-tbtn"
        >
          <FiSettings className="size-4.5" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
