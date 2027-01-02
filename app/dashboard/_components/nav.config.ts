import type { ComponentType } from "react";
import { FaClipboardList, FaTools } from "react-icons/fa";
import {
  FiActivity,
  FiCalendar,
  FiDatabase,
  FiFileText,
  FiGlobe,
  FiHome,
  FiMail,
  FiMessageCircle,
  FiPackage,
  FiSliders,
  FiUploadCloud,
  FiUserCheck,
} from "react-icons/fi";
import { TbFileInvoice } from "react-icons/tb";
import type { UserRole } from "@/shared/auth/auth.types";

export interface NavSubItem {
  label: string;
  href: string;
  matchView?: string | null;
  matchTab?: string | null;
}

export interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  roles?: readonly UserRole[];
  group: "top" | "commercial" | "analytics" | "system";
  subItems?: readonly NavSubItem[];
}

export const navItems: NavItem[] = [
  { label: "Resumen", href: "/dashboard", icon: FiHome, group: "top" },
  {
    label: "Órdenes",
    href: "/dashboard/orders",
    icon: FaClipboardList,
    group: "commercial",
    subItems: [
      {
        label: "Todas las órdenes",
        href: "/dashboard/orders",
        matchView: null,
      },
      {
        label: "Pedidos de productos",
        href: "/dashboard/orders?view=products",
        matchView: "products",
      },
      {
        label: "Solicitudes de servicios",
        href: "/dashboard/orders?view=services",
        matchView: "services",
      },
      {
        label: "Tablero",
        href: "/dashboard/orders?view=bench",
        matchView: "bench",
      },
    ],
  },
  {
    label: "Presupuestos",
    href: "/dashboard/quotes",
    icon: TbFileInvoice,
    group: "commercial",
  },
  {
    label: "Agenda",
    href: "/dashboard/schedule",
    icon: FiCalendar,
    group: "commercial",
  },
  {
    label: "Productos",
    href: "/dashboard/products",
    icon: FiPackage,
    group: "commercial",
  },
  {
    label: "Servicios",
    href: "/dashboard/services",
    icon: FaTools,
    group: "commercial",
  },
  {
    label: "Clientes",
    href: "/dashboard/customers",
    icon: FiUserCheck,
    group: "commercial",
  },
  {
    label: "WhatsApp",
    href: "/dashboard/whatsapp",
    icon: FiMessageCircle,
    group: "commercial",
  },
  {
    label: "Mensajes",
    href: "/dashboard/contact",
    icon: FiMail,
    group: "commercial",
  },
  {
    label: "Reportes",
    href: "/dashboard/reports",
    icon: FiFileText,
    group: "analytics",
    subItems: [
      { label: "Resumen", href: "/dashboard/reports", matchTab: null },
      {
        label: "Tráfico web",
        href: "/dashboard/reports?tab=analytics",
        matchTab: "analytics",
      },
      {
        label: "Rendimiento",
        href: "/dashboard/reports?tab=performance",
        matchTab: "performance",
      },
    ],
  },
  {
    label: "Datasets",
    href: "/dashboard/datasets",
    icon: FiDatabase,
    group: "analytics",
  },
  {
    label: "Importaciones",
    href: "/dashboard/imports",
    icon: FiUploadCloud,
    group: "analytics",
  },
  {
    label: "Campos personalizados",
    href: "/dashboard/custom-fields",
    icon: FiSliders,
    roles: ["SUPER_ADMIN"],
    group: "system",
  },
  {
    label: "Webhooks",
    href: "/dashboard/webhooks",
    icon: FiGlobe,
    roles: ["SUPER_ADMIN"],
    group: "system",
  },
  {
    label: "Auditoría",
    href: "/dashboard/audit",
    icon: FiActivity,
    roles: ["SUPER_ADMIN"],
    group: "system",
  },
];

export function getVisibleNavItems(user: { role: UserRole } | null): NavItem[] {
  return navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );
}

export function isNavHrefActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname.startsWith(href);
}

export function isNavSubItemActive(
  pathname: string,
  searchParams: { get: (key: string) => string | null },
  parentHref: string,
  sub: NavSubItem,
): boolean {
  if (!isNavHrefActive(pathname, parentHref)) return false;
  const currentView = searchParams.get("view") ?? searchParams.get("tab");
  const currentTab = searchParams.get("tab");
  if (sub.matchView !== undefined) {
    return sub.matchView === null
      ? !currentView
      : currentView === sub.matchView;
  }
  if (sub.matchTab !== undefined) {
    return sub.matchTab === null ? !currentTab : currentTab === sub.matchTab;
  }
  return false;
}
