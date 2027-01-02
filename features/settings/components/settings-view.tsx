"use client";

import { useSearchParams } from "next/navigation";
import {
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { IconType } from "react-icons";
import {
  FiBriefcase,
  FiDatabase,
  FiSliders,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { SettingsAppearanceTab } from "@/features/settings/components/settings-appearance-tab";
import { SettingsCompanyTab } from "@/features/settings/components/settings-company-tab";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";

type SettingsTab = "company" | "profile" | "team" | "appearance" | "data";

const TAB_DESCRIPTIONS: Record<SettingsTab, string> = {
  company: "Datos de Fiber Connect y valores predeterminados para presupuestos",
  profile: "Tu foto, nombre visible y contraseña de acceso",
  team: "Usuarios del panel y permisos por módulo",
  appearance: "Tema visual, color principal, densidad y animaciones",
  data: "Resumen de registros y exportación rápida en CSV",
};

const TAB_ICONS: Record<SettingsTab, IconType> = {
  company: FiBriefcase,
  profile: FiUser,
  team: FiUsers,
  appearance: FiSliders,
  data: FiDatabase,
};

const TAB_LABELS: Record<SettingsTab, string> = {
  company: "Empresa",
  profile: "Perfil",
  team: "Usuarios y roles",
  appearance: "Apariencia",
  data: "Datos",
};

export interface SettingsViewProps {
  profileSlot?: ReactNode;
  usersSlot?: ReactNode;
  dataSlot?: ReactNode;
}

function SettingsViewInner({
  profileSlot,
  usersSlot,
  dataSlot,
}: SettingsViewProps) {
  const searchParams = useSearchParams();
  const { user } = useSession();
  const { notifications, showSuccess, showError, removeNotification } =
    useToast();
  const { canAccess } = useRolePermissions();

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const canViewProducts = canAccess(user?.role, "products");
  const canViewServices = canAccess(user?.role, "services");
  const canViewOrders = canAccess(user?.role, "orders");
  const canViewCustomers = canAccess(user?.role, "customers_whatsapp");
  const canViewData =
    Boolean(dataSlot) &&
    (canViewProducts || canViewServices || canViewOrders || canViewCustomers);
  const canViewTeam =
    Boolean(usersSlot) && isSuperAdmin && canAccess(user?.role, "users");

  const [activeTab, setActiveTab] = useState<SettingsTab>(() => {
    const tab = searchParams.get("tab");
    if (
      tab === "company" ||
      tab === "profile" ||
      tab === "appearance" ||
      (tab === "data" && canViewData) ||
      (tab === "team" && canViewTeam)
    ) {
      return tab;
    }
    return "company";
  });

  const containerRef = useRef<HTMLDivElement>(null);

  useUrlQuerySync({ tab: activeTab }, { tab: "company" });

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (
      tab === "company" ||
      tab === "profile" ||
      tab === "appearance" ||
      (tab === "data" && canViewData) ||
      (tab === "team" && canViewTeam)
    ) {
      setActiveTab(tab);
    }
  }, [searchParams, canViewData, canViewTeam]);

  useDashboardEntrance(containerRef, [activeTab]);

  const tabs = useMemo(() => {
    const base: Array<{ id: SettingsTab; label: string }> = [
      { id: "company", label: "Empresa" },
      { id: "profile", label: "Perfil" },
    ];
    if (canViewTeam) {
      base.push({ id: "team", label: "Usuarios y roles" });
    }
    base.push({ id: "appearance", label: "Apariencia" });
    if (canViewData) {
      base.push({ id: "data", label: "Datos" });
    }
    return base;
  }, [canViewTeam, canViewData]);

  return (
    <div ref={containerRef} className="space-y-3">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Configuración"
            className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {TAB_DESCRIPTIONS[activeTab]}
          </p>
        </div>
        <div className="fc-phead-actions">
          <span className="fc-phead-date">{TAB_LABELS[activeTab]}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12 xl:items-start">
        <aside className="min-w-0 xl:col-span-3 xl:sticky xl:top-4">
          <div className="xl:hidden">
            <DashboardTabs
              activeId={activeTab}
              onChange={setActiveTab}
              ariaLabel="Secciones de configuración"
              tabs={tabs}
            />
          </div>

          <nav
            data-card
            aria-label="Secciones de configuración"
            className="t-card hidden rounded-[22px] p-3 xl:block"
          >
            <p className="px-2.5 pt-1.5 pb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-(--t-faint)">
              Secciones
            </p>
            <div className="space-y-1">
              {tabs.map((tab) => {
                const Icon = TAB_ICONS[tab.id];
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-[16px] px-2.5 py-2 text-left transition-colors ${
                      active
                        ? "bg-(--t-card-2) text-(--t-text)"
                        : "text-(--t-muted) hover:bg-(--t-card-2) hover:text-(--t-text)"
                    }`}
                  >
                    <span
                      className={`t-disc ${active ? "t-badge-accent" : ""}`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 text-[13.5px] font-semibold leading-tight truncate">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </aside>

        <div className="min-w-0 xl:col-span-9">
          {activeTab === "company" && (
            <SettingsCompanyTab
              isSuperAdmin={isSuperAdmin}
              onSuccess={showSuccess}
              onError={showError}
            />
          )}

          {activeTab === "profile" && profileSlot}

          {activeTab === "team" && canViewTeam && usersSlot}

          {activeTab === "appearance" && (
            <SettingsAppearanceTab
              onSuccess={showSuccess}
              onError={showError}
            />
          )}

          {activeTab === "data" && canViewData && dataSlot}
        </div>
      </div>

      <ToastContainer
        notifications={notifications}
        onClose={removeNotification}
      />
    </div>
  );
}

export function SettingsView(props: SettingsViewProps) {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <SettingsViewInner {...props} />
    </Suspense>
  );
}
