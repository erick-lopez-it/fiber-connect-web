"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { FiCheckCircle, FiRefreshCw, FiShield } from "react-icons/fi";
import { ACTION_LABELS, ENTITY_LABELS } from "@/features/audit/audit.constants";
import { AuditFilterBar } from "@/features/audit/components/audit-filter-bar";
import { AuditLogList } from "@/features/audit/components/audit-log-list";
import { useAuditLogs } from "@/features/audit/hooks/use-audit-logs";
import {
  type AuditIntegrityResult,
  auditApi,
} from "@/features/audit/services/audit.service";
import { useSession } from "@/shared/auth/session-context";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import {
  DashboardPageSkeleton,
  DashboardSectionSkeleton,
} from "@/shared/ui/dashboard-skeletons";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { downloadStructuredCsv } from "@/shared/utils/csv-export";
import type { ExportFormat } from "@/shared/utils/server-export";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";

const AUDIT_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "createdAt", label: "Fecha", type: "datetime" },
  { key: "user", label: "Usuario", type: "text", width: 24 },
  { key: "entity", label: "Entidad", type: "text", width: 18 },
  { key: "action", label: "Acción", type: "text", width: 24 },
  { key: "outcome", label: "Resultado", type: "text", width: 18 },
];

function AuditManagerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user: currentUser } = useSession();
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  const [entityFilter, setEntityFilter] = useState(
    () => searchParams.get("entity") ?? "",
  );
  const [actionFilter, setActionFilter] = useState(
    () => searchParams.get("action") ?? "",
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<AuditIntegrityResult | null>(
    null,
  );
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useUrlQuerySync(
    isSuperAdmin ? { action: actionFilter, entity: entityFilter } : {},
    { action: "", entity: "" },
  );

  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") {
      router.push("/dashboard");
    }
  }, [currentUser, router]);

  const { logs, total, loading, error, refetch, setFilters, filters } =
    useAuditLogs(
      {
        limit: 50,
        offset: 0,
        action: actionFilter || undefined,
        entity: entityFilter || undefined,
      },
      { enabled: isSuperAdmin },
    );

  useDashboardEntrance(containerRef, [loading]);

  if (!isSuperAdmin) return null;

  const limit = filters.limit ?? 50;
  const offset = filters.offset ?? 0;
  const currentPage = Math.floor(offset / Math.max(1, limit)) + 1;
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, limit)));

  const handleExportAudit = (format: ExportFormat) => {
    const rows = logs.map((log) => ({
      createdAt: log.createdAt,
      user: log.userName || log.userId || "Sistema",
      entity: ENTITY_LABELS[log.entity] || log.entity,
      action: ACTION_LABELS[log.action]?.label || log.action,
      outcome: log.outcome || "",
    }));

    if (format === "xlsx") {
      downloadXlsx({
        filename: "auditoria-fiber-connect.xlsx",
        title: "Registro de auditoría",
        subtitle: `${rows.length} eventos en la vista actual (de ${total} totales)`,
        sheetName: "Auditoría",
        columns: AUDIT_EXPORT_COLUMNS,
        rows,
        includeSummarySheet: true,
        metadata: [
          { label: "Eventos totales", value: total },
          { label: "Página actual", value: currentPage },
        ],
      });
    } else {
      downloadStructuredCsv({
        filename: "auditoria-fiber-connect.csv",
        columns: AUDIT_EXPORT_COLUMNS,
        rows,
      });
    }
  };

  const handleFilterChange = (nextAction?: string) => {
    setFilters({
      ...filters,
      entity: entityFilter || undefined,
      action:
        (nextAction !== undefined ? nextAction : actionFilter) || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      offset: 0,
    });
  };

  const handleVerifyIntegrity = async () => {
    setVerifying(true);
    setVerifyError(null);
    try {
      setVerifyResult(await auditApi.verify(200));
    } catch (err) {
      setVerifyError(
        err instanceof Error
          ? err.message
          : "No se pudo verificar la integridad",
      );
    } finally {
      setVerifying(false);
    }
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setFilters({ ...filters, offset: (clamped - 1) * limit });
  };

  return (
    <div ref={containerRef} className="space-y-3 min-w-0">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)">
            Auditoría
          </h1>
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            Trazabilidad de las acciones realizadas en la plataforma · {total}{" "}
            eventos registrados
          </p>
        </div>

        <div className="fc-phead-actions">
          <button
            type="button"
            onClick={() => void handleVerifyIntegrity()}
            disabled={verifying}
            className="t-btn disabled:opacity-50"
          >
            <FiShield className="size-4 shrink-0" />
            <span>{verifying ? "Verificando…" : "Verificar integridad"}</span>
          </button>
          <ExportActionMenu
            disabled={logs.length === 0}
            onExportXlsx={() => handleExportAudit("xlsx")}
            onExportCsv={() => handleExportAudit("csv")}
          />
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="t-btn-primary"
          >
            <FiRefreshCw
              className={`size-4 shrink-0 ${loading ? "animate-spin" : ""}`}
            />
            <span>Actualizar</span>
          </button>
        </div>
      </header>

      <section className="t-card rounded-[22px] p-4 md:p-5 min-w-0">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4 lg:divide-x lg:divide-(--t-line)">
          {[
            { label: "Eventos totales", value: total },
            { label: "En esta vista", value: logs.length },
            { label: "Página actual", value: currentPage },
            { label: "Páginas", value: totalPages },
          ].map((kpi) => (
            <div key={kpi.label} className="min-w-0 lg:px-5 first:lg:pl-0">
              <dt className="flex items-center gap-2 text-[12.5px] font-medium text-(--t-muted)">
                <span className="t-tick t-tick-muted" aria-hidden="true" />
                {kpi.label}
              </dt>
              <dd className="mt-1.5 text-[26px] font-semibold tracking-[-0.02em] leading-none text-(--t-text) tabular-nums">
                {kpi.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {verifyResult && (
        <div
          role="status"
          className={`t-card rounded-[22px] p-4 md:p-5 flex flex-wrap items-center justify-between gap-3 min-w-0 ${verifyResult.tamperedIds.length > 0 ? "border border-(--t-bad)" : ""}`}
        >
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] min-w-0">
            <span className="t-disc" aria-hidden="true">
              <FiCheckCircle
                className={`size-4 shrink-0 ${verifyResult.tamperedIds.length > 0 ? "text-(--t-bad)" : "text-(--t-good)"}`}
              />
            </span>
            <span className="font-semibold text-(--t-text)">
              Integridad HMAC: {verifyResult.verified}/{verifyResult.total}{" "}
              verificados
            </span>
            {verifyResult.legacyCount > 0 && (
              <span className="text-(--t-muted)">
                · {verifyResult.legacyCount} previos sin firma
              </span>
            )}
            {verifyResult.tamperedIds.length > 0 && (
              <span className="text-(--t-bad) font-semibold">
                · {verifyResult.tamperedIds.length} con discrepancia
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setVerifyResult(null)}
            className="t-link text-[12px]"
          >
            Ocultar
          </button>
        </div>
      )}

      {verifyError && (
        <div
          role="alert"
          className="t-card rounded-[22px] p-4 text-[13px] text-(--t-bad)"
        >
          {verifyError}
        </div>
      )}
      <AuditFilterBar
        entityFilter={entityFilter}
        actionFilter={actionFilter}
        startDate={startDate}
        endDate={endDate}
        onEntityChange={setEntityFilter}
        onActionChange={setActionFilter}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onApply={handleFilterChange}
      />

      {loading ? (
        <DashboardSectionSkeleton />
      ) : error ? (
        <DashboardErrorState
          title="No pudimos cargar los registros de auditoría"
          description={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <AuditLogList
          logs={logs}
          total={total}
          offset={offset}
          currentPage={currentPage}
          totalPages={totalPages}
          loading={loading}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}

export default function AuditManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <AuditManagerInner />
    </Suspense>
  );
}
