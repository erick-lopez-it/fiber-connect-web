"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiInbox,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardSegmented } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { buildWhatsAppUrl } from "@/shared/utils/whatsapp-templates";
import {
  CONTACT_FILTER_CHIPS,
  CONTACT_STATUS_LABELS,
  type ContactMessage,
  type ContactMessageStatus,
  type ContactStatusFilter,
} from "../contact.types";
import { useContactMessages } from "../hooks/use-contact-messages";
import { ContactInboxList } from "./contact-inbox-list";
import {
  ContactMessageDetailCard,
  ContactMessageDrawer,
} from "./contact-message-drawer";

function ContactInboxManagerInner() {
  const router = useRouter();
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const { company } = useCompanySettings();
  const { notifications, showSuccess, showError, removeNotification } =
    useToast();

  const allowed = canAccess(user?.role, "customers_whatsapp");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user && !allowed) router.push("/dashboard");
  }, [user, allowed, router]);

  const inbox = useContactMessages({ enabled: allowed });
  useDashboardEntrance(containerRef, [inbox.loading]);

  const filteredMessages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return inbox.messages;
    return inbox.messages.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q),
    );
  }, [inbox.messages, searchTerm]);

  const selectedMessage = useMemo(
    () => inbox.messages.find((m) => m.id === selectedId) ?? null,
    [inbox.messages, selectedId],
  );

  const desktopMessage = selectedMessage ?? filteredMessages[0] ?? null;

  const newCount = useMemo(
    () => inbox.messages.filter((m) => m.status === "NEW").length,
    [inbox.messages],
  );

  const activeFilterLabel = useMemo(
    () =>
      CONTACT_FILTER_CHIPS.find((c) => c.id === inbox.statusFilter)?.label ??
      "Todos",
    [inbox.statusFilter],
  );

  if (!allowed) return null;

  const handleSelectMessage = (id: string) => {
    setSelectedId(id);
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(min-width: 1280px)").matches
    ) {
      setDrawerOpen(true);
    }
  };

  const handleStatusChange = async (
    id: string,
    nextStatus: ContactMessageStatus,
  ) => {
    try {
      await inbox.updateStatus(id, nextStatus);
      showSuccess("Estado actualizado", CONTACT_STATUS_LABELS[nextStatus]);
    } catch (err) {
      showError("Error", getErrorMessage(err, "No se pudo cambiar el estado"));
    }
  };

  const getWhatsAppHref = (m: ContactMessage) =>
    buildWhatsAppUrl(
      m.phone ?? null,
      `Hola ${m.name}, te respondemos desde ${company.brandName} por tu consulta "${m.subject}".`,
    );

  if (inbox.loading && inbox.messages.length === 0) {
    return <DashboardPageSkeleton />;
  }

  if (inbox.error && inbox.messages.length === 0) {
    return (
      <DashboardErrorState
        title="No pudimos cargar la bandeja de mensajes"
        description={inbox.error}
        onRetry={() => void inbox.refetch()}
      />
    );
  }

  return (
    <div ref={containerRef} className="min-w-0 space-y-3">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Mensajes de contacto"
            className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)"
          />
          <p className="mt-1.5 text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {inbox.pagination.total}{" "}
            {inbox.pagination.total === 1 ? "consulta" : "consultas"} recibidas
            {newCount > 0 ? ` · ${newCount} sin leer` : ""}
          </p>
        </div>

        <div className="fc-phead-actions min-w-0">
          <div className="max-w-full overflow-x-auto">
            <DashboardSegmented<ContactStatusFilter>
              value={inbox.statusFilter}
              onChange={inbox.setStatusFilter}
              ariaLabel="Filtrar mensajes por estado"
              options={CONTACT_FILTER_CHIPS}
            />
          </div>
          <button
            type="button"
            onClick={() => void inbox.refetch()}
            disabled={inbox.loading}
            className="t-btn"
          >
            <FiRefreshCw
              className={`size-4 shrink-0 ${inbox.loading ? "animate-spin" : ""}`}
            />
            <span>Actualizar</span>
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 items-start xl:grid-cols-12">
        <div
          data-card
          className="t-card rounded-[22px] p-4 md:p-5 min-w-0 xl:col-span-7 space-y-4"
        >
          <div className="t-chead">
            <span className="t-disc" aria-hidden="true">
              <FiInbox className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
                Bandeja de entrada
              </h2>
              <p className="text-[12px] text-(--t-muted) truncate">
                Filtro: {activeFilterLabel}
              </p>
            </div>
            <span className="t-badge tabular-nums">
              {filteredMessages.length}
            </span>
          </div>

          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
            <input
              type="text"
              aria-label="Buscar mensajes"
              placeholder="Buscar remitente, asunto o mensaje…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="t-input t-input-search w-full"
            />
          </div>

          <ContactInboxList
            messages={filteredMessages}
            selectedId={desktopMessage?.id ?? null}
            updatingId={inbox.updatingId}
            getWhatsAppHref={getWhatsAppHref}
            onSelect={handleSelectMessage}
            onStatusChange={(id, st) => void handleStatusChange(id, st)}
          />

          {inbox.pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-(--t-line) text-[12.5px] text-(--t-muted) tabular-nums">
              <span>
                Página {inbox.pagination.page} de {inbox.pagination.totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!inbox.pagination.hasPrev}
                  onClick={() => inbox.setPage((p) => Math.max(1, p - 1))}
                  className="t-btn-sm disabled:opacity-40"
                >
                  <FiChevronLeft className="size-3.5" />
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={!inbox.pagination.hasNext}
                  onClick={() => inbox.setPage((p) => p + 1)}
                  className="t-btn-sm disabled:opacity-40"
                >
                  Siguiente
                  <FiChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="hidden xl:block xl:col-span-5 min-w-0 xl:sticky xl:top-22">
          <ContactMessageDetailCard
            message={desktopMessage}
            companyBrandName={company.brandName}
            updating={Boolean(
              desktopMessage && inbox.updatingId === desktopMessage.id,
            )}
            onStatusChange={(id, status) => void handleStatusChange(id, status)}
          />
        </div>
      </section>

      <ContactMessageDrawer
        message={drawerOpen ? selectedMessage : null}
        companyBrandName={company.brandName}
        updating={Boolean(
          selectedMessage && inbox.updatingId === selectedMessage.id,
        )}
        onClose={() => setDrawerOpen(false)}
        onStatusChange={(id, status) => void handleStatusChange(id, status)}
      />

      <ToastContainer
        notifications={notifications}
        onClose={removeNotification}
      />
    </div>
  );
}

export default function ContactInboxManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ContactInboxManagerInner />
    </Suspense>
  );
}
