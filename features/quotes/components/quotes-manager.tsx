"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import { useCustomers } from "@/features/customers/hooks/use-customers";
import { useProducts } from "@/features/products/hooks/use-products";
import { useServices } from "@/features/services/hooks/use-services";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { useQuoteActions } from "../hooks/use-quote-actions";
import { useQuoteEditor } from "../hooks/use-quote-editor";
import { useQuotes } from "../hooks/use-quotes";
import {
  computeQuoteCounts,
  exportQuotes,
  filterQuotes,
  parseInitialQuotesTab,
  parseInitialStatusFilter,
} from "../quote-editor.utils";
import type { QuotesTab, StatusFilter } from "../quotes.types";
import QuoteConvertModal from "./quote-convert-modal";
import { QUOTE_STATUS_LABELS } from "./quote-document";
import QuoteEditorForm from "./quote-editor-form";
import QuotePreviewDrawer from "./quote-preview-drawer";
import QuotesHeader from "./quotes-header";
import QuotesListView from "./quotes-list-view";
import QuotesPipelineBar from "./quotes-pipeline-bar";

function QuotesManagerInner() {
  const searchParams = useSearchParams();
  const quotesHook = useQuotes();
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const canAccessProducts = canAccess(user?.role, "products");
  const canAccessServices = canAccess(user?.role, "services");
  const canAccessCustomers = canAccess(user?.role, "customers_whatsapp");
  const { products } = useProducts({ autoFetch: canAccessProducts });
  const { services } = useServices({ autoFetch: canAccessServices });
  const { customers: existingCustomers } = useCustomers(undefined, undefined, {
    autoFetch: canAccessCustomers,
  });
  const { company, templates } = useCompanySettings();
  const { notifications, showSuccess, showError, removeNotification } =
    useToast();

  const [activeTab, setActiveTab] = useState<QuotesTab>(() =>
    parseInitialQuotesTab(searchParams),
  );
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? searchParams.get("search") ?? "",
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseInitialStatusFilter(searchParams),
  );

  const containerRef = useRef<HTMLDivElement>(null);

  useUrlQuerySync(
    { tab: activeTab, status: statusFilter, q: searchTerm },
    { tab: "list", status: "ALL", q: "" },
  );
  useDashboardEntrance(containerRef, [quotesHook.loaded, activeTab]);

  const editor = useQuoteEditor({
    quotesApi: quotesHook,
    isNewFromQuery: searchParams.get("new") === "1",
    activeTab,
    setActiveTab,
    defaultQuoteValidDays: company.defaultQuoteValidDays,
    products: products ?? [],
    services: services ?? [],
    existingCustomers,
    showSuccess,
    showError,
  });

  const actions = useQuoteActions({
    updateQuoteStatus: quotesHook.updateQuoteStatus,
    duplicateQuote: quotesHook.duplicateQuote,
    deleteQuote: quotesHook.deleteQuote,
    convertQuoteOnServer: quotesHook.convertQuote,
    showSuccess,
    showError,
  });

  const counts = useMemo(
    () => computeQuoteCounts(quotesHook.quotes),
    [quotesHook.quotes],
  );
  const filteredQuotes = useMemo(
    () => filterQuotes(quotesHook.quotes, searchTerm, statusFilter),
    [quotesHook.quotes, searchTerm, statusFilter],
  );

  return (
    <div ref={containerRef} className="space-y-4">
      <QuotesHeader
        counts={counts}
        error={quotesHook.error}
        canExport={filteredQuotes.length > 0}
        onRetry={() => void quotesHook.refetch()}
        onExportXlsx={() =>
          exportQuotes(filteredQuotes, QUOTE_STATUS_LABELS, "xlsx")
        }
        onExportCsv={() =>
          exportQuotes(filteredQuotes, QUOTE_STATUS_LABELS, "csv")
        }
        onStartNew={editor.startNewQuote}
      />

      <QuotesPipelineBar counts={counts} />

      <DashboardTabs
        activeId={activeTab}
        onChange={(nextTab) => {
          if (nextTab === "list") editor.requestReturnToList();
          else setActiveTab(nextTab);
        }}
        ariaLabel="Vistas de presupuestos"
        tabs={[
          { id: "list", label: "Listado", badge: counts.ALL },
          {
            id: "editor",
            label: editor.editingId
              ? "Editando presupuesto"
              : "Nuevo presupuesto",
          },
        ]}
      />

      {activeTab === "list" ? (
        <QuotesListView
          totalQuotesCount={quotesHook.quotes.length}
          filteredQuotes={filteredQuotes}
          counts={counts}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          companyInfo={company}
          quoteSendTemplate={templates.quoteSend}
          onStartNew={editor.startNewQuote}
          onPreview={actions.setPreviewQuote}
          onEdit={editor.startEditQuote}
          onConvert={actions.setConvertQuote}
          onDuplicate={(q) => void actions.handleDuplicateQuote(q)}
          onDelete={actions.setDeleteConfirmId}
          onStatusChange={(id, status) =>
            void actions.handleStatusChange(id, status)
          }
        />
      ) : (
        <QuoteEditorForm
          editor={editor}
          products={products ?? []}
          services={services ?? []}
          existingCustomers={existingCustomers}
          companyInfo={company}
          quoteSendTemplate={templates.quoteSend}
        />
      )}

      <QuotePreviewDrawer
        quote={actions.previewQuote}
        companyInfo={company}
        quoteSendTemplate={templates.quoteSend}
        onClose={() => actions.setPreviewQuote(null)}
        onConvert={actions.setConvertQuote}
        onEdit={editor.startEditQuote}
        onDuplicate={(q) => void actions.handleDuplicateQuote(q)}
      />

      {actions.deleteConfirmId && (
        <ConfirmModal
          isOpen={true}
          title="Eliminar presupuesto"
          message="¿Estás seguro de que deseas eliminar este presupuesto? Esta acción no se puede deshacer."
          onConfirm={() => {
            if (actions.deleteConfirmId) {
              void actions.handleDeleteQuote(actions.deleteConfirmId);
            }
          }}
          onClose={() => actions.setDeleteConfirmId(null)}
          type="danger"
        />
      )}

      {editor.discardConfirmOpen && (
        <ConfirmModal
          isOpen={true}
          title="Descartar cambios sin guardar"
          message="Tenés cambios pendientes en este presupuesto. ¿Querés volver al listado y descartarlos?"
          confirmText="Descartar"
          onConfirm={editor.confirmDiscardAndReturn}
          onClose={() => editor.setDiscardConfirmOpen(false)}
          type="warning"
        />
      )}

      <QuoteConvertModal
        quote={actions.convertQuote}
        onClose={() => actions.setConvertQuote(null)}
        onConvert={actions.handleConvertQuoteToOrder}
      />

      <ToastContainer
        notifications={notifications}
        onClose={removeNotification}
      />
    </div>
  );
}

export default function QuotesManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <QuotesManagerInner />
    </Suspense>
  );
}
