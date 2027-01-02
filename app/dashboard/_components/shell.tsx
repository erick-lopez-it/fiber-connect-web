"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import Header from "@/app/dashboard/_components/header";
import DashboardShellSkeleton from "@/app/dashboard/_components/shell-skeleton";
import Sidebar from "@/app/dashboard/_components/sidebar";
import { useAuth } from "@/features/auth/context/auth-provider";
import { ShellBadgesProvider } from "@/features/dashboard/context/shell-badges-context";
import { useDashboardAppearance } from "@/features/dashboard/hooks/use-dashboard-appearance";
import { getPermissionIdForHref } from "@/shared/auth/permissions";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";

const DashboardCommandPalette = dynamic(
  () => import("@/app/dashboard/_components/command-palette"),
  { ssr: false },
);
const KeyboardShortcutsModal = dynamic(
  () =>
    import("@/app/dashboard/_components/quick-modals").then(
      (mod) => mod.KeyboardShortcutsModal,
    ),
  { ssr: false },
);
const HelpCenterModal = dynamic(
  () =>
    import("@/app/dashboard/_components/quick-modals").then(
      (mod) => mod.HelpCenterModal,
    ),
  { ssr: false },
);

export default function DashboardShell({ children }: { children: ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isTabletRail, setIsTabletRail] = useState(false);
  const [isFinderOpen, setIsFinderOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [gArmed, setGArmed] = useState(false);
  const { appearance } = useDashboardAppearance();
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    isAuthenticated,
    isLoading,
    sessionStatus,
    sessionError,
    retrySession,
    logout,
  } = useAuth();
  const { canAccess } = useRolePermissions();
  const didRedirectRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void pathname;
    scrollRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    if (isLoading || isAuthenticated) {
      didRedirectRef.current = false;
      return;
    }
    if (sessionStatus === "anonymous" && !didRedirectRef.current) {
      didRedirectRef.current = true;
      router.replace("/login?session=expired");
    }
  }, [isAuthenticated, isLoading, sessionStatus, router]);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".fc-dashboard");
    if (!root) return;
    root.dataset.accent = appearance.accent;
    root.dataset.accentMode = appearance.accentMode;
  }, [appearance.accent, appearance.accentMode]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 761px) and (max-width: 999px)");
    const sync = () => setIsTabletRail(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    let chordTimer: ReturnType<typeof setTimeout> | null = null;
    const clearChord = () => {
      if (chordTimer) {
        clearTimeout(chordTimer);
        chordTimer = null;
      }
      setGArmed(false);
    };

    const CHORD_ROUTES: Record<string, string> = {
      r: "/dashboard",
      o: "/dashboard/orders",
      q: "/dashboard/quotes",
      a: "/dashboard/schedule",
      p: "/dashboard/products",
      s: "/dashboard/services",
      c: "/dashboard/customers",
      w: "/dashboard/whatsapp",
      e: "/dashboard/reports",
      ",": "/dashboard/settings",
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        clearChord();
        setIsFinderOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditable =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable;
      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      const lowerKey = e.key.toLowerCase();

      if (gArmed) {
        const dest = CHORD_ROUTES[lowerKey];
        clearChord();
        if (dest) {
          e.preventDefault();
          const permId = getPermissionIdForHref(dest);
          if (!permId || canAccess(user?.role, permId)) {
            router.push(dest);
          }
          return;
        }
      }

      if (lowerKey === "g") {
        e.preventDefault();
        setGArmed(true);
        if (chordTimer) clearTimeout(chordTimer);
        chordTimer = setTimeout(() => setGArmed(false), 950);
        return;
      }

      if (e.key === "[") {
        e.preventDefault();
        setIsCollapsed((prev) => !prev);
      } else if (lowerKey === "n") {
        e.preventDefault();
        if (canAccess(user?.role, "products")) {
          router.push("/dashboard/products?new=1");
        }
      } else if (e.key === "?") {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (chordTimer) clearTimeout(chordTimer);
    };
  }, [router, gArmed, user?.role, canAccess]);

  if (sessionStatus === "unavailable") {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-screen items-center justify-center px-6"
      >
        <div className="t-card w-full max-w-lg p-7 space-y-5" role="alert">
          <h1 className="text-2xl font-semibold text-(--t-text)">
            No pudimos comprobar tu sesión
          </h1>
          <p className="text-[14px] text-(--t-muted)">{sessionError}</p>
          <button
            type="button"
            className="t-btn-primary"
            onClick={() => void retrySession()}
          >
            Reintentar sesión
          </button>
        </div>
      </main>
    );
  }

  if (isLoading || !isAuthenticated) {
    return <DashboardShellSkeleton />;
  }

  const effectiveCollapsed = isTabletRail || isCollapsed;
  const activeRoutePermId = getPermissionIdForHref(pathname);
  const routeAllowed =
    !activeRoutePermId || canAccess(user?.role, activeRoutePermId);

  return (
    <ShellBadgesProvider>
      <div
        className="fc-app"
        data-collapsed={effectiveCollapsed ? "true" : undefined}
      >
        <Sidebar
          isCollapsed={effectiveCollapsed}
          setIsCollapsed={setIsCollapsed}
          isMobileSheetOpen={isMobileSheetOpen}
          setIsMobileSheetOpen={setIsMobileSheetOpen}
          onOpenFinder={() => setIsFinderOpen(true)}
          onOpenHelp={() => setIsHelpOpen(true)}
        />

        <div className="fc-stage">
          <Header
            onOpenFinder={() => setIsFinderOpen(true)}
            onOpenShortcuts={() => setIsShortcutsOpen(true)}
            onOpenHelp={() => setIsHelpOpen(true)}
          />

          <div ref={scrollRef} className="fc-scroll">
            <main
              id="main-content"
              tabIndex={-1}
              className="fc-main-content outline-none"
            >
              {sessionStatus === "logout-failed" && (
                <div
                  role="alert"
                  className="t-card mb-5 p-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
                >
                  <p className="text-[14px] text-(--t-text)">{sessionError}</p>
                  <button
                    type="button"
                    className="t-btn-primary shrink-0"
                    onClick={() =>
                      void logout()
                        .then(() => router.replace("/login"))
                        .catch(() => {})
                    }
                  >
                    Reintentar cierre de sesión
                  </button>
                </div>
              )}
              {routeAllowed ? (
                <Suspense fallback={<DashboardPageSkeleton />}>
                  {children}
                </Suspense>
              ) : (
                <div
                  role="alert"
                  className="t-card p-8 max-w-lg mx-auto mt-8 text-center space-y-4"
                >
                  <h1 className="text-[20px] font-semibold text-(--t-text)">
                    Acceso restringido
                  </h1>
                  <p className="text-[13.5px] text-(--t-muted)">
                    Tu rol actual no tiene permisos habilitados para este
                    módulo.
                  </p>
                  <button
                    type="button"
                    onClick={() => router.replace("/dashboard")}
                    className="t-btn-primary"
                  >
                    Volver al resumen
                  </button>
                </div>
              )}
            </main>
          </div>
        </div>
      </div>

      {isFinderOpen && (
        <DashboardCommandPalette
          isOpen={isFinderOpen}
          onClose={() => setIsFinderOpen(false)}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
          onOpenHelp={() => setIsHelpOpen(true)}
        />
      )}

      {isShortcutsOpen && (
        <KeyboardShortcutsModal
          isOpen={isShortcutsOpen}
          onClose={() => setIsShortcutsOpen(false)}
        />
      )}

      {isHelpOpen && (
        <HelpCenterModal
          isOpen={isHelpOpen}
          onClose={() => setIsHelpOpen(false)}
          onOpenFinder={() => setIsFinderOpen(true)}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
        />
      )}

      {gArmed && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-140 px-3.5 py-2 rounded-2xl bg-(--t-side) text-(--t-side-text) text-[12px] font-semibold shadow-(--t-shadow-pop) ring-1 ring-white/15 whitespace-nowrap"
        >
          Ir a: <kbd className="px-1">R</kbd> Resumen ·{" "}
          <kbd className="px-1">O</kbd> Órdenes · <kbd className="px-1">Q</kbd>{" "}
          Presupuestos · <kbd className="px-1">A</kbd> Agenda ·{" "}
          <kbd className="px-1">P</kbd> Productos ·{" "}
          <kbd className="px-1">S</kbd> Servicios ·{" "}
          <kbd className="px-1">C</kbd> Clientes · <kbd className="px-1">W</kbd>{" "}
          WhatsApp · <kbd className="px-1">E</kbd> Reportes ·{" "}
          <kbd className="px-1">,</kbd> Config
        </div>
      )}
    </ShellBadgesProvider>
  );
}
