export interface AuditLog {
  id: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "READ" | "SECURITY";
  entity: string;
  entityId: string;
  userId: string | null;
  userName: string | null;
  changes: Record<string, unknown> | string | null;
  createdAt: string;
  requestId?: string | null;
  actorType?: "USER" | "API_KEY" | "PUBLIC" | "SYSTEM";
  source?: string;
  outcome?: "SUCCESS" | "FAILURE" | "DENIED";
  eventType?: string | null;
}

export interface AuditLogFilters {
  entity?: string;
  userId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface AuditLogResponse {
  items: AuditLog[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}
