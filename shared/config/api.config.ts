const DEFAULT_API_URL = "http://localhost:4000";

const validateApiUrl = (url: string): string => {
  const candidate = url.trim().replace(/\/+$/, "");

  if (!candidate) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_API_URL es obligatoria en produccion");
    }
    return DEFAULT_API_URL;
  }

  try {
    const parsed = new URL(candidate);
    const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(
      parsed.hostname,
    );
    const isAllowedProtocol =
      parsed.protocol === "https:" ||
      (parsed.protocol === "http:" && isLoopback);

    if (!isAllowedProtocol || parsed.username || parsed.password) {
      throw new Error(
        "La URL debe usar HTTPS (HTTP solo se admite en loopback para una API local)",
      );
    }

    return parsed.origin;
  } catch (error) {
    throw new Error(
      `NEXT_PUBLIC_API_URL invalida: ${error instanceof Error ? error.message : "valor no reconocido"}`,
      { cause: error },
    );
  }
};

export const API_CONFIG = {
  BASE_URL: validateApiUrl(process.env.NEXT_PUBLIC_API_URL || ""),
  ENDPOINTS: {
    AUTH: {
      LOGIN: "/api/v1/auth/login",
      VERIFY_OTP: "/api/v1/auth/verify-otp",
      RESEND_OTP: "/api/v1/auth/resend-otp",
      LOGOUT: "/api/v1/auth/logout",
      LOGOUT_ALL: "/api/v1/auth/logout-all",
      REFRESH: "/api/v1/auth/refresh",
      ME: "/api/v1/auth/me",
      PROFILE: "/api/v1/auth/profile",
      AVATAR: "/api/v1/auth/profile/avatar",
      SESSIONS: "/api/v1/auth/sessions",
      API_KEYS: "/api/v1/auth/api-keys",
      PASSWORD_CHANGE: "/api/v1/auth/change-password/request",
      PASSWORD_CHANGE_CONFIRM: "/api/v1/auth/change-password/confirm",
      PASSWORD_RESET: "/api/v1/auth/forgot-password",
      PASSWORD_RESET_CONFIRM: "/api/v1/auth/reset-password",
    },
    PRODUCTS: "/api/v1/products",
    PRODUCTS_IMAGE: (id: string) =>
      `/api/v1/products/${encodeURIComponent(id)}/image`,
    PRODUCTS_CATEGORIES: "/api/v1/products/categories",
    PRODUCTS_BULK_STATUS: "/api/v1/products/bulk-status",
    PRODUCTS_BULK_PRICE: "/api/v1/products/bulk-price",
    SERVICES: "/api/v1/services",
    ORDERS: "/api/v1/orders",
    ORDERS_TRACK: "/api/v1/orders/track",
    ORDERS_BULK_STATUS: "/api/v1/orders/bulk-status",
    ORDERS_BULK_PAID: "/api/v1/orders/bulk-paid",
    PRODUCT_CHECKOUT: "/api/v1/orders",
    QUOTES: "/api/v1/quotes",
    QUOTES_CONVERT: (id: string) =>
      `/api/v1/quotes/${encodeURIComponent(id)}/convert`,
    QUOTES_DUPLICATE: (id: string) =>
      `/api/v1/quotes/${encodeURIComponent(id)}/duplicate`,
    CUSTOMERS: "/api/v1/customers",
    CUSTOMERS_BY_PHONE: (phone: string) =>
      `/api/v1/customers/by-phone/${encodeURIComponent(phone)}`,
    SCHEDULE: "/api/v1/schedule",
    SCHEDULE_AVAILABILITY: "/api/v1/schedule/availability",
    SCHEDULE_RESCHEDULE: (orderId: string) =>
      `/api/v1/schedule/${encodeURIComponent(orderId)}/reschedule`,
    DASHBOARD: "/api/v1/dashboard/summary",
    DASHBOARD_DATASETS: "/api/v1/dashboard/datasets",
    CUSTOM_FIELDS: "/api/v1/custom-fields",
    CUSTOM_FIELDS_ENTITY: (entity: string) =>
      `/api/v1/custom-fields/${encodeURIComponent(entity)}`,
    CUSTOM_FIELDS_ITEM: (entity: string, id: string) =>
      `/api/v1/custom-fields/${encodeURIComponent(entity)}/${encodeURIComponent(id)}`,
    DATASETS: "/api/v1/datasets",
    DATASETS_RECORDS: (id: string) =>
      `/api/v1/datasets/${encodeURIComponent(id)}/records`,
    DATASETS_AGGREGATE: (id: string) =>
      `/api/v1/datasets/${encodeURIComponent(id)}/aggregate`,
    DATASETS_EXPORT_CSV: (id: string) =>
      `/api/v1/datasets/${encodeURIComponent(id)}/export.csv`,
    IMPORTS: "/api/v1/imports",
    IMPORTS_PREVIEW: "/api/v1/imports/preview",
    IMPORTS_COMMIT: "/api/v1/imports/commit",
    IMPORTS_ROLLBACK: (batchId: string) =>
      `/api/v1/imports/${encodeURIComponent(batchId)}/rollback`,
    REPORTS: "/api/v1/reports/summary",
    REPORTS_ORDERS_CSV: "/api/v1/reports/orders.csv",
    REPORTS_CUSTOMERS_CSV: "/api/v1/reports/customers.csv",
    REPORTS_PRODUCTS_CSV: "/api/v1/reports/products.csv",
    REPORTS_SERVICES_CSV: "/api/v1/reports/services.csv",
    REPORTS_QUOTES_CSV: "/api/v1/reports/quotes.csv",
    REPORTS_AUDIT_CSV: "/api/v1/reports/audit.csv",
    SEARCH: "/api/v1/search",
    SETTINGS: "/api/v1/settings",
    SETTINGS_PUBLIC: "/api/v1/settings/public",
    PERMISSIONS: "/api/v1/permissions",
    WHATSAPP: "/api/v1/whatsapp",
    CONTACT: "/api/v1/contact",
    USERS: "/api/v1/users",
    AUDIT: "/api/v1/audit",
    AUDIT_VERIFY: "/api/v1/audit/verify",
    ANALYTICS: "/api/v1/analytics",
    WEBHOOKS_ENDPOINTS: "/api/v1/webhooks/endpoints",
    WEBHOOKS_DELIVERIES: "/api/v1/webhooks/deliveries",
    WEBHOOKS_RETRY: (id: string) =>
      `/api/v1/webhooks/deliveries/${encodeURIComponent(id)}/retry`,
  },
  DEFAULT_OPTIONS: {
    credentials: "include" as RequestCredentials,
    headers: {},
  },
} as const;

const resolveStoragePublicUrl = (): string | null => {
  const raw = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
};

export const resolveApiAssetUrl = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^[/\\]{2}/.test(trimmed)) return "";

  try {
    const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed);
    if (hasScheme) {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return "";
      }
      return parsed.toString();
    }

    const relativePath = trimmed.replace(/^\/+/, "");
    if (!relativePath) return "";

    const storageBase = resolveStoragePublicUrl();
    const base = storageBase ? `${storageBase}/` : `${API_CONFIG.BASE_URL}/`;
    const baseUrl = new URL(base);
    const parsed = new URL(relativePath, baseUrl);

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    if (parsed.origin !== baseUrl.origin) {
      return "";
    }
    if (storageBase && !parsed.pathname.startsWith(baseUrl.pathname)) {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
};
