"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { useCustomers } from "@/features/customers/hooks/use-customers";
import { useProductOrders } from "@/features/orders/hooks/use-product-orders";
import { useServiceOrders } from "@/features/orders/hooks/use-service-orders";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { useWhatsAppEditor } from "../hooks/use-whatsapp-editor";
import { useWhatsAppLibrary } from "../hooks/use-whatsapp-library";
import type { WhatsAppLaunchPayload } from "../whatsapp.utils";
import {
  computeWhatsAppQueues,
  openWhatsAppChatAndLog,
} from "../whatsapp-editor.utils";
import { WhatsAppHistoryTab } from "./whatsapp-history-tab";
import { WhatsAppQueueTab } from "./whatsapp-queue-tab";
import { WhatsAppTemplatesTab } from "./whatsapp-templates-tab";

type StudioTab = "templates" | "queue" | "history";

function WhatsAppManagerInner() {
  const searchParams = useSearchParams();
  const library = useWhatsAppLibrary();
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const canAccessOrders = canAccess(user?.role, "orders");
  const canAccessCustomers = canAccess(user?.role, "customers_whatsapp");
  const { company } = useCompanySettings();
  const {
    orders: productOrders,
    loading: loadingProducts,
    markWhatsappSent,
    refetch: refetchProductOrders,
  } = useProductOrders({ autoFetch: canAccessOrders });
  const { orders: serviceOrders, loading: loadingServices } = useServiceOrders({
    autoFetch: canAccessOrders,
  });
  const { customers } = useCustomers(productOrders, serviceOrders, {
    autoFetch: canAccessCustomers,
  });
  const { notifications, showSuccess, showError, removeNotification } =
    useToast();

  const [activeTab, setActiveTab] = useState<StudioTab>(() => {
    const t = searchParams.get("tab");
    return t === "queue" || t === "history" || t === "templates"
      ? t
      : "templates";
  });
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? "",
  );
  const [markingOrderId, setMarkingOrderId] = useState<string | null>(null);

  useUrlQuerySync(
    { tab: activeTab, q: searchTerm },
    { tab: "templates", q: "" },
  );

  const containerRef = useRef<HTMLDivElement>(null);
  useDashboardEntrance(containerRef, [library.loaded, activeTab]);

  const editor = useWhatsAppEditor({
    library,
    customers,
    companyBrandName: company.brandName,
    companyPhone: company.phone,
    searchTerm,
    onActivateTemplatesTab: () => setActiveTab("templates"),
    showSuccess,
    showError,
  });

  const queues = useMemo(
    () => computeWhatsAppQueues(productOrders, serviceOrders, customers),
    [productOrders, serviceOrders, customers],
  );

  const launchWhatsApp = (opts: WhatsAppLaunchPayload) =>
    openWhatsAppChatAndLog(opts, library.recordSend, showError);

  const handleMarkOrderSent = async (orderId: string) => {
    setMarkingOrderId(orderId);
    try {
      await markWhatsappSent(orderId);
      await refetchProductOrders();
      showSuccess("Confirmación marcada como enviada");
    } catch (err) {
      showError(
        "Error",
        getErrorMessage(err, "No se pudo actualizar la orden"),
      );
    } finally {
      setMarkingOrderId(null);
    }
  };

  if (
    !library.loaded ||
    (canAccessOrders && (loadingProducts || loadingServices))
  ) {
    return <DashboardPageSkeleton />;
  }

  return (
    <div ref={containerRef} className="min-w-0 space-y-3">
      {library.error && (
        <div
          role="alert"
          className="rounded-xl border border-current/20 bg-(--t-bad-soft) px-4 py-3 text-[12.5px] text-(--t-bad) flex flex-wrap items-center justify-between gap-2"
        >
          <span>{library.error}</span>
          <button
            type="button"
            onClick={() => void library.refetch()}
            className="t-btn-ghost h-8 px-3 text-[12px]"
          >
            Reintentar
          </button>
        </div>
      )}

      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="WhatsApp"
            className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)"
          />
          <p className="mt-1.5 text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {library.templates.length} plantillas activas ·{" "}
            {queues.pendingProductQueue.length} pedidos sin confirmar ·{" "}
            {library.sendLog.length} envíos registrados
          </p>
        </div>

        <div className="fc-phead-actions min-w-0">
          <div className="max-w-full overflow-x-auto">
            <DashboardSegmented<StudioTab>
              value={activeTab}
              onChange={setActiveTab}
              ariaLabel="Vistas de mensajería WhatsApp"
              options={[
                { id: "templates", label: "Plantillas" },
                { id: "queue", label: "Cola de envíos" },
                { id: "history", label: "Historial" },
              ]}
            />
          </div>
          <button
            type="button"
            onClick={() => void editor.handleNewTemplate()}
            className="t-btn-primary"
          >
            <FiPlus className="size-4 shrink-0" />
            <span>Nueva plantilla</span>
          </button>
        </div>
      </header>

      {activeTab === "templates" && (
        <WhatsAppTemplatesTab
          editor={editor}
          searchTerm={searchTerm}
          onSearchTermChange={setSearchTerm}
          customers={customers}
          companyBrandName={company.brandName}
          onLaunchWhatsApp={launchWhatsApp}
        />
      )}

      {activeTab === "queue" && (
        <WhatsAppQueueTab
          templates={library.templates}
          companyBrandName={company.brandName}
          pendingProductQueue={queues.pendingProductQueue}
          activeServiceVisits={queues.activeServiceVisits}
          pendingDebtCustomers={queues.pendingDebtCustomers}
          markingOrderId={markingOrderId}
          onMarkOrderSent={(id) => void handleMarkOrderSent(id)}
          onLaunchWhatsApp={launchWhatsApp}
        />
      )}

      {activeTab === "history" && (
        <WhatsAppHistoryTab
          sendLog={library.sendLog}
          onClearHistory={() => {
            library.clearSendLog();
            showSuccess("Historial limpiado");
          }}
        />
      )}

      <ToastContainer
        notifications={notifications}
        onClose={removeNotification}
      />
    </div>
  );
}

export default function WhatsAppManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <WhatsAppManagerInner />
    </Suspense>
  );
}
