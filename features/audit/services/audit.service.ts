import { API_CONFIG } from "@/shared/config/api.config";
import { apiClientWithMeta, apiGet } from "@/shared/utils/api-client";
import type {
  AuditLog,
  AuditLogFilters,
  AuditLogResponse,
} from "../audit.types";

export interface AuditIntegrityResult {
  total: number;
  verified: number;
  tamperedIds: string[];
  legacyCount: number;
}

export const auditApi = {
  getAll: async (filters?: AuditLogFilters): Promise<AuditLogResponse> => {
    const params = new URLSearchParams();
    const limit = filters?.limit ?? 50;
    const offset = filters?.offset ?? 0;
    const page = Math.floor(offset / Math.max(1, limit)) + 1;

    if (filters?.entity) params.set("entity", filters.entity);
    if (filters?.userId) params.set("userId", filters.userId);
    if (filters?.action) params.set("action", filters.action);
    if (filters?.startDate) {
      const fromDate = filters.startDate.includes("T")
        ? filters.startDate
        : `${filters.startDate}T00:00:00.000Z`;
      params.set("from", fromDate);
    }
    if (filters?.endDate) {
      const toDate = filters.endDate.includes("T")
        ? filters.endDate
        : `${filters.endDate}T23:59:59.999Z`;
      params.set("to", toDate);
    }
    params.set("page", String(page));
    params.set("limit", String(limit));

    const url = `${API_CONFIG.ENDPOINTS.AUDIT}?${params.toString()}`;
    const res = await apiClientWithMeta<AuditLog[]>(url);
    const total = res.meta?.pagination?.total ?? res.data.length;

    return {
      items: res.data,
      pagination: {
        total,
        limit,
        offset,
      },
    };
  },

  verify: (limit = 200): Promise<AuditIntegrityResult> => {
    return apiGet<AuditIntegrityResult>(
      `${API_CONFIG.ENDPOINTS.AUDIT_VERIFY}?limit=${limit}`,
    );
  },
};
