import type { UserRole } from "./auth.types";

export type PermissionModuleId =
  | "dashboard"
  | "orders"
  | "quotes"
  | "schedule"
  | "products"
  | "services"
  | "customers_whatsapp"
  | "reports"
  | "datasets"
  | "users"
  | "audit";

export interface PermissionModuleDefinition {
  id: PermissionModuleId;
  label: string;
  description: string;
  group: "Gestión" | "Catálogo" | "Análisis" | "Sistema";
  adminEditable: boolean;
  defaultAdmin: boolean;
}

export const PERMISSION_MODULES: readonly PermissionModuleDefinition[] = [
  {
    id: "dashboard",
    label: "Resumen",
    description: "Indicadores generales, ingresos y actividad reciente",
    group: "Análisis",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "orders",
    label: "Órdenes",
    description: "Pedidos de productos, solicitudes de servicio y estados",
    group: "Gestión",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "quotes",
    label: "Presupuestos",
    description: "Creación de cotizaciones, PDF y envío por WhatsApp",
    group: "Gestión",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "schedule",
    label: "Agenda",
    description: "Calendario semanal y mensual de instalaciones",
    group: "Gestión",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "products",
    label: "Productos",
    description: "Catálogo, precios y control de stock",
    group: "Catálogo",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "services",
    label: "Servicios",
    description: "Alta, edición y estado de servicios disponibles",
    group: "Catálogo",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "customers_whatsapp",
    label: "Clientes y WhatsApp",
    description: "Directorio de clientes, historial y plantillas de WhatsApp",
    group: "Gestión",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "reports",
    label: "Reportes",
    description: "Ingresos por período, métodos de pago y tráfico web",
    group: "Análisis",
    adminEditable: true,
    defaultAdmin: true,
  },
  {
    id: "datasets",
    label: "Datasets e Importación",
    description: "Tablas dinámicas, métricas fijadas e importación CSV",
    group: "Análisis",
    adminEditable: true,
    defaultAdmin: false,
  },
  {
    id: "users",
    label: "Usuarios y roles",
    description: "Gestión de cuentas, roles y permisos del panel",
    group: "Sistema",
    adminEditable: false,
    defaultAdmin: false,
  },
  {
    id: "audit",
    label: "Auditoría",
    description: "Historial de cambios y eventos de seguridad",
    group: "Sistema",
    adminEditable: false,
    defaultAdmin: false,
  },
];

export type RolePermissionMap = Record<PermissionModuleId, boolean>;

export const DEFAULT_ADMIN_PERMISSIONS: RolePermissionMap = {
  dashboard: true,
  orders: true,
  quotes: true,
  schedule: true,
  products: true,
  services: true,
  customers_whatsapp: true,
  reports: true,
  datasets: false,
  users: false,
  audit: false,
};

export const EMPTY_ADMIN_PERMISSIONS: RolePermissionMap = {
  dashboard: false,
  orders: false,
  quotes: false,
  schedule: false,
  products: false,
  services: false,
  customers_whatsapp: false,
  reports: false,
  datasets: false,
  users: false,
  audit: false,
};

export type RolePresetId = "standard" | "commercial" | "field";

export const ROLE_PERMISSION_PRESETS: ReadonlyArray<{
  id: RolePresetId;
  label: string;
  permissions: RolePermissionMap;
}> = [
  {
    id: "standard",
    label: "Todos los módulos",
    permissions: { ...DEFAULT_ADMIN_PERMISSIONS },
  },
  {
    id: "commercial",
    label: "Ventas y clientes",
    permissions: {
      dashboard: true,
      orders: true,
      quotes: true,
      schedule: false,
      products: true,
      services: false,
      customers_whatsapp: true,
      reports: true,
      datasets: false,
      users: false,
      audit: false,
    },
  },
  {
    id: "field",
    label: "Operación y agenda",
    permissions: {
      dashboard: true,
      orders: true,
      quotes: false,
      schedule: true,
      products: false,
      services: true,
      customers_whatsapp: false,
      reports: false,
      datasets: false,
      users: false,
      audit: false,
    },
  },
];

export function hasModulePermission(
  role: UserRole | undefined,
  moduleId: PermissionModuleId,
  adminPerms: RolePermissionMap,
): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (role !== "ADMIN") return false;
  const def = PERMISSION_MODULES.find((m) => m.id === moduleId);
  if (def && !def.adminEditable) return false;
  return Boolean(adminPerms[moduleId]);
}

export function getPermissionIdForHref(
  href: string,
): PermissionModuleId | null {
  const path = href.split("?")[0];
  if (path === "/dashboard") return "dashboard";
  if (path.startsWith("/dashboard/orders")) return "orders";
  if (path.startsWith("/dashboard/quotes")) return "quotes";
  if (path.startsWith("/dashboard/schedule")) return "schedule";
  if (path.startsWith("/dashboard/products")) return "products";
  if (path.startsWith("/dashboard/services")) return "services";
  if (
    path.startsWith("/dashboard/customers") ||
    path.startsWith("/dashboard/whatsapp") ||
    path.startsWith("/dashboard/contact")
  ) {
    return "customers_whatsapp";
  }
  if (path.startsWith("/dashboard/reports")) return "reports";
  if (
    path.startsWith("/dashboard/datasets") ||
    path.startsWith("/dashboard/imports")
  ) {
    return "datasets";
  }
  if (
    path.startsWith("/dashboard/users") ||
    path.startsWith("/dashboard/custom-fields") ||
    path.startsWith("/dashboard/webhooks")
  ) {
    return "users";
  }
  if (path.startsWith("/dashboard/audit")) return "audit";
  return null;
}
