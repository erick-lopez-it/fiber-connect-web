export const ALLOWED_API_KEY_SCOPES = [
  "*",
  "products:read",
  "products:write",
  "services:read",
  "services:write",
  "contact:read",
  "contact:write",
  "customers:read",
  "customers:write",
  "whatsapp:read",
  "whatsapp:write",
  "analytics:read",
  "dashboard:read",
  "reports:read",
  "audit:read",
  "search:read",
  "orders:read",
  "orders:write",
  "quotes:read",
  "quotes:write",
  "schedule:read",
  "schedule:write",
  "datasets:read",
  "datasets:write",
  "imports:write",
  "custom_fields:write",
] as const;

export type ApiKeyScope = (typeof ALLOWED_API_KEY_SCOPES)[number];

export interface ApiKeyScopeGroup {
  id: string;
  label: string;
  read?: ApiKeyScope;
  write?: ApiKeyScope;
}

export const API_KEY_SCOPE_GROUPS: ReadonlyArray<ApiKeyScopeGroup> = [
  {
    id: "products",
    label: "Productos",
    read: "products:read",
    write: "products:write",
  },
  {
    id: "services",
    label: "Servicios",
    read: "services:read",
    write: "services:write",
  },
  {
    id: "orders",
    label: "Órdenes",
    read: "orders:read",
    write: "orders:write",
  },
  {
    id: "quotes",
    label: "Presupuestos",
    read: "quotes:read",
    write: "quotes:write",
  },
  {
    id: "schedule",
    label: "Agenda",
    read: "schedule:read",
    write: "schedule:write",
  },
  {
    id: "customers",
    label: "Clientes",
    read: "customers:read",
    write: "customers:write",
  },
  {
    id: "contact",
    label: "Contacto",
    read: "contact:read",
    write: "contact:write",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    read: "whatsapp:read",
    write: "whatsapp:write",
  },
  {
    id: "datasets",
    label: "Datasets",
    read: "datasets:read",
    write: "datasets:write",
  },
  { id: "imports", label: "Importaciones", write: "imports:write" },
  {
    id: "custom_fields",
    label: "Campos personalizados",
    write: "custom_fields:write",
  },
  { id: "dashboard", label: "Resumen", read: "dashboard:read" },
  { id: "reports", label: "Reportes", read: "reports:read" },
  { id: "analytics", label: "Analítica", read: "analytics:read" },
  { id: "audit", label: "Auditoría", read: "audit:read" },
  { id: "search", label: "Búsqueda", read: "search:read" },
];

export const DEFAULT_API_KEY_SCOPES: ApiKeyScope[] = [
  "products:read",
  "services:read",
  "orders:read",
  "orders:write",
];

export const READ_ONLY_API_KEY_SCOPES: ApiKeyScope[] =
  ALLOWED_API_KEY_SCOPES.filter((scope): scope is ApiKeyScope =>
    scope.endsWith(":read"),
  );

export function formatApiKeyScopeLabel(scope: string): string {
  if (scope === "*") return "Acceso total";
  for (const group of API_KEY_SCOPE_GROUPS) {
    if (group.read === scope) return `${group.label} · Lectura`;
    if (group.write === scope) return `${group.label} · Escritura`;
  }
  return scope;
}
