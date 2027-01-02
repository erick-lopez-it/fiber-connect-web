"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { FiCopy, FiKey, FiPlus, FiRefreshCw } from "react-icons/fi";
import { useSession } from "@/shared/auth/session-context";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { useWebhooks } from "../hooks/use-webhooks";
import type {
  CreateWebhookEndpointInput,
  UpdateWebhookEndpointInput,
  WebhookEndpoint,
} from "../webhooks.types";
import { WebhookDeliveriesTab } from "./webhook-deliveries-tab";
import { WebhookEndpointModal } from "./webhook-endpoint-modal";
import { WebhookEndpointsList } from "./webhook-endpoints-list";

type WebhooksTab = "endpoints" | "deliveries";

function WebhooksManagerInner() {
  const router = useRouter();
  const { user: currentUser } = useSession();
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  const { notifications, showSuccess, showError, removeNotification } =
    useToast();

  const [activeTab, setActiveTab] = useState<WebhooksTab>("endpoints");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEndpoint, setEditingEndpoint] =
    useState<WebhookEndpoint | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WebhookEndpoint | null>(
    null,
  );
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentUser && currentUser.role !== "SUPER_ADMIN") {
      router.push("/dashboard");
    }
  }, [currentUser, router]);

  const wh = useWebhooks({ enabled: isSuperAdmin });
  useDashboardEntrance(containerRef, [wh.loadingEndpoints, activeTab]);

  if (!isSuperAdmin) return null;

  const activeCount = wh.endpoints.filter((ep) => !ep.disabled).length;

  const handleCreate = async (input: CreateWebhookEndpointInput) => {
    const created = await wh.createEndpoint(input);
    if (created.secret) setRevealedSecret(created.secret);
    showSuccess("Endpoint creado", created.url);
  };

  const handleUpdate = async (
    id: string,
    input: UpdateWebhookEndpointInput,
  ) => {
    await wh.updateEndpoint(id, input);
    showSuccess("Endpoint actualizado");
  };

  const handleToggleDisabled = async (ep: WebhookEndpoint) => {
    try {
      await wh.updateEndpoint(ep.id, { disabled: !ep.disabled });
      showSuccess(ep.disabled ? "Endpoint activado" : "Endpoint pausado");
    } catch (err) {
      showError(
        "Error",
        getErrorMessage(err, "No se pudo actualizar el estado"),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await wh.deleteEndpoint(deleteTarget.id);
      setDeleteTarget(null);
      showSuccess("Endpoint eliminado");
    } catch (err) {
      showError(
        "Error",
        getErrorMessage(err, "No se pudo eliminar el endpoint"),
      );
    }
  };

  const handleRetryDelivery = async (deliveryId: string) => {
    try {
      await wh.retryDelivery(deliveryId);
      showSuccess("Reintento encolado");
    } catch (err) {
      showError(
        "Error",
        getErrorMessage(err, "No se pudo reintentar la entrega"),
      );
    }
  };

  const handleCopySecret = async () => {
    if (!revealedSecret) return;
    try {
      await navigator.clipboard.writeText(revealedSecret);
      showSuccess("Secreto copiado al portapapeles");
    } catch {
      showError("Error", "No se pudo copiar el secreto");
    }
  };

  if (wh.loadingEndpoints && wh.endpoints.length === 0) {
    return <DashboardPageSkeleton />;
  }

  return (
    <div ref={containerRef} className="space-y-3 min-w-0">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)">
            Webhooks
          </h1>
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            Notificá a sistemas externos cuando ocurran eventos en tu operación.{" "}
            {wh.endpoints.length} endpoints · {activeCount} activos ·{" "}
            {wh.deliveriesTotal} entregas registradas
          </p>
        </div>

        <div className="fc-phead-actions">
          <button
            type="button"
            onClick={() =>
              void Promise.all([wh.fetchEndpoints(), wh.fetchDeliveries()])
            }
            disabled={wh.loadingEndpoints}
            className="t-btn"
          >
            <FiRefreshCw
              className={`size-4 shrink-0 ${wh.loadingEndpoints ? "animate-spin" : ""}`}
            />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingEndpoint(null);
              setModalOpen(true);
            }}
            className="t-btn-primary"
          >
            <FiPlus className="size-4 shrink-0" />
            <span>Nuevo endpoint</span>
          </button>
        </div>
      </header>

      <section className="t-card rounded-[22px] p-4 md:p-5 min-w-0">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4 lg:divide-x lg:divide-(--t-line)">
          {[
            { label: "Endpoints", value: wh.endpoints.length },
            { label: "Activos", value: activeCount },
            { label: "Pausados", value: wh.endpoints.length - activeCount },
            { label: "Entregas", value: wh.deliveriesTotal },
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

      {revealedSecret && (
        <div
          role="status"
          className="t-card-deep rounded-[22px] p-4 md:p-5 flex flex-wrap items-center justify-between gap-3 min-w-0"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="t-disc" aria-hidden="true">
              <FiKey className="size-4" />
            </span>
            <div className="space-y-1 min-w-0">
              <p className="text-[13.5px] font-semibold text-(--t-text)">
                Guardá el secreto HMAC del endpoint (se muestra una sola vez)
              </p>
              <p className="text-[12px] font-mono text-(--t-muted) break-all">
                {revealedSecret}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopySecret()}
              className="t-btn-sm"
            >
              <FiCopy className="size-3.5" />
              Copiar
            </button>
            <button
              type="button"
              onClick={() => setRevealedSecret(null)}
              className="t-link text-[12px]"
            >
              Ocultar
            </button>
          </div>
        </div>
      )}

      <DashboardTabs
        activeId={activeTab}
        onChange={setActiveTab}
        ariaLabel="Secciones de webhooks"
        tabs={[
          { id: "endpoints", label: "Endpoints", badge: wh.endpoints.length },
          { id: "deliveries", label: "Entregas", badge: wh.deliveriesTotal },
        ]}
      />
      {activeTab === "endpoints" ? (
        <WebhookEndpointsList
          endpoints={wh.endpoints}
          error={wh.errorEndpoints}
          mutatingId={wh.mutatingId}
          onRetryLoad={() => void wh.fetchEndpoints()}
          onViewDeliveries={(endpointId) => {
            wh.setFilters({ ...wh.filters, endpointId, offset: 0 });
            setActiveTab("deliveries");
          }}
          onToggleDisabled={(ep) => void handleToggleDisabled(ep)}
          onEdit={(ep) => {
            setEditingEndpoint(ep);
            setModalOpen(true);
          }}
          onDelete={setDeleteTarget}
        />
      ) : (
        <WebhookDeliveriesTab
          endpoints={wh.endpoints}
          deliveries={wh.deliveries}
          total={wh.deliveriesTotal}
          loading={wh.loadingDeliveries}
          error={wh.errorDeliveries}
          filters={wh.filters}
          retryingId={wh.retryingId}
          onFiltersChange={wh.setFilters}
          onRefresh={() => void wh.fetchDeliveries()}
          onRetry={(id) => void handleRetryDelivery(id)}
        />
      )}

      <WebhookEndpointModal
        isOpen={modalOpen}
        endpoint={editingEndpoint}
        onClose={() => {
          setModalOpen(false);
          setEditingEndpoint(null);
        }}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar endpoint"
        message={
          deleteTarget
            ? `¿Seguro que querés eliminar el webhook "${deleteTarget.url}"? Dejará de recibir notificaciones.`
            : ""
        }
        confirmText="Eliminar"
        type="danger"
        isLoading={Boolean(deleteTarget && wh.mutatingId === deleteTarget.id)}
      />

      <ToastContainer
        notifications={notifications}
        onClose={removeNotification}
      />
    </div>
  );
}

export default function WebhooksManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <WebhooksManagerInner />
    </Suspense>
  );
}
