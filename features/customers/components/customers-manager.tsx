"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import {
  FiClock,
  FiPlus,
  FiSearch,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import { useProductOrders } from "@/features/orders/hooks/use-product-orders";
import { useServiceOrders } from "@/features/orders/hooks/use-service-orders";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { formatCurrency } from "@/shared/utils/formatters";
import {
  buildCustomerWhatsAppHref,
  CUSTOMER_FILTER_CHIPS,
  type CustomerFilter,
  type CustomerSummary,
  computeCustomerMetrics,
  exportCustomers,
  filterCustomerSummaries,
} from "../customers.utils";
import {
  type CustomerMutationInput,
  useCustomers,
} from "../hooks/use-customers";
import { CustomerFormModal } from "./customer-form-modal";
import CustomerHistoryDrawer from "./customer-history-drawer";
import CustomersListView from "./customers-list-view";

function CustomersManagerInner() {
  const searchParams = useSearchParams();
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const canAccessOrders = canAccess(user?.role, "orders");
  const { notifications, showSuccess, showError, removeNotification } =
    useToast();

  const prod = useProductOrders({ autoFetch: canAccessOrders });
  const svc = useServiceOrders({ autoFetch: canAccessOrders });
  const { company, templates } = useCompanySettings();

  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? searchParams.get("search") ?? "",
  );
  const [filter, setFilter] = useState<CustomerFilter>("ALL");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] =
    useState<CustomerSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerSummary | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  useUrlQuerySync({ q: searchTerm }, { q: "" });

  const containerRef = useRef<HTMLDivElement>(null);
  const crm = useCustomers(prod.orders, svc.orders);

  const loading =
    (canAccessOrders && (prod.loading || svc.loading)) || crm.loading;
  const fetchError =
    crm.error ?? (canAccessOrders ? (prod.error ?? svc.error) : null) ?? null;

  useDashboardEntrance(containerRef, [loading]);

  const getCustomerWaHref = (c: CustomerSummary) =>
    buildCustomerWhatsAppHref(c, company.brandName, templates);

  const metrics = useMemo(
    () => computeCustomerMetrics(crm.customers),
    [crm.customers],
  );
  const filteredCustomers = useMemo(
    () => filterCustomerSummaries(crm.customers, searchTerm, filter),
    [crm.customers, searchTerm, filter],
  );

  const selectedCustomer = useMemo(
    () => crm.customers.find((c) => c.key === selectedKey) ?? null,
    [crm.customers, selectedKey],
  );

  const handleOpenEdit = (customer: CustomerSummary) => {
    setEditingCustomer(customer);
    setFormOpen(true);
    if (!customer.id) return;
    void crm
      .getCustomerById(customer.id)
      .then((f) =>
        setEditingCustomer((p) =>
          p?.id === f.id
            ? {
                ...p,
                name: f.name,
                phone: f.phone,
                email: f.email,
                address: f.address,
                notes: f.notes ?? null,
                customFields: f.customFields ?? null,
              }
            : p,
        ),
      )
      .catch(() => {});
  };

  const handleSubmitCustomer = async (input: CustomerMutationInput) => {
    if (editingCustomer?.id) {
      await crm.updateCustomer(editingCustomer.id, input);
      showSuccess("Cliente actualizado", input.name);
    } else {
      await crm.createCustomer(input);
      showSuccess("Cliente creado", input.name);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      await crm.deleteCustomer(deleteTarget.id);
      if (selectedKey === deleteTarget.key) setSelectedKey(null);
      setDeleteTarget(null);
      showSuccess("Cliente eliminado");
    } catch (err) {
      showError(
        "Error",
        getErrorMessage(err, "No se pudo eliminar el cliente"),
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading && crm.customers.length === 0) return <DashboardPageSkeleton />;

  if (fetchError && crm.customers.length === 0) {
    return (
      <DashboardErrorState
        title="No pudimos cargar los clientes"
        description={fetchError}
        onRetry={() =>
          void Promise.all([
            ...(canAccessOrders ? [prod.refetch(), svc.refetch()] : []),
            crm.refetch(),
          ])
        }
      />
    );
  }

  const avgBilled =
    metrics.total > 0 ? Math.round(metrics.totalBilled / metrics.total) : 0;
  const recurringRate =
    metrics.total > 0
      ? Math.round((metrics.recurring / metrics.total) * 100)
      : 0;

  return (
    <div ref={containerRef} className="space-y-4">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Clientes"
            className="text-[28px] sm:text-[34px] font-semibold leading-[1.06] tracking-[-0.025em] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {metrics.total} clientes · {metrics.recurring} recurrentes ·{" "}
            {formatCurrency(metrics.totalBilled)} facturado ·{" "}
            {formatCurrency(metrics.totalPending)} pendiente
          </p>
        </div>

        <div className="fc-phead-actions">
          <ExportActionMenu
            disabled={filteredCustomers.length === 0}
            onExportXlsx={() => exportCustomers(filteredCustomers, "xlsx")}
            onExportCsv={() => exportCustomers(filteredCustomers, "csv")}
          />
          <button
            type="button"
            onClick={() => {
              setEditingCustomer(null);
              setFormOpen(true);
            }}
            className="t-btn-primary"
          >
            <FiPlus className="size-4" />
            Nuevo cliente
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-12">
        <div
          data-card
          className="t-card-deep rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-4"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiTrendingUp className="size-4" />
              </span>
              <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
                Facturación acumulada
              </h2>
            </div>
            <span className="t-badge tabular-nums">
              {metrics.total} {metrics.total === 1 ? "cta." : "ctas."}
            </span>
          </div>

          <div>
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
              {formatCurrency(metrics.totalBilled)}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted) tabular-nums">
              Promedio por cliente: {formatCurrency(avgBilled)}
            </p>
          </div>
        </div>

        <div
          data-card
          className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-3"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiClock className="size-4" />
              </span>
              <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
                Saldo pendiente
              </h2>
            </div>
            <span className="t-badge">
              {metrics.totalPending > 0 ? "Activo" : "Al día"}
            </span>
          </div>

          <div>
            <p
              className={`text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] tabular-nums truncate ${
                metrics.totalPending > 0 ? "text-(--t-warn)" : "text-(--t-text)"
              }`}
            >
              {formatCurrency(metrics.totalPending)}
            </p>
            <p className="mt-1.5 text-[12px] text-(--t-muted)">
              {metrics.totalPending > 0
                ? "Importe pendiente en cuentas"
                : "Sin saldos pendientes"}
            </p>
          </div>
        </div>

        <div
          data-card
          className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 sm:col-span-2 xl:col-span-5"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiUsers className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
                  Directorio comercial
                </h2>
                <p className="text-[12px] text-(--t-muted) truncate">
                  Composición y recurrencia de cartera
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-(--t-line)">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick t-tick-ink h-3.5!" aria-hidden="true" />
                <span className="text-[12px] font-medium text-(--t-muted) truncate">
                  Total
                </span>
              </div>
              <p className="mt-1.5 text-[24px] sm:text-[26px] font-semibold leading-none tracking-[-0.02em] text-(--t-text) tabular-nums">
                {metrics.total}
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick h-3.5!" aria-hidden="true" />
                <span className="text-[12px] font-medium text-(--t-muted) truncate">
                  Recurrentes
                </span>
              </div>
              <p className="mt-1.5 text-[24px] sm:text-[26px] font-semibold leading-none tracking-[-0.02em] text-(--t-text) tabular-nums">
                {metrics.recurring}
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick t-tick-muted h-3.5!" aria-hidden="true" />
                <span className="text-[12px] font-medium text-(--t-muted) truncate">
                  Recurrencia
                </span>
              </div>
              <p className="mt-1.5 text-[24px] sm:text-[26px] font-semibold leading-none tracking-[-0.02em] text-(--t-text) tabular-nums">
                {recurringRate}%
              </p>
            </div>
          </div>
        </div>
      </section>

      <div
        data-card
        className="t-card rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center"
      >
        <div className="relative w-full lg:max-w-xs shrink-0">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
          <input
            type="text"
            aria-label="Buscar clientes"
            placeholder="Buscar cliente, celular o email…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="t-input t-input-search w-full"
          />
        </div>

        <div className="fc-chips-scroll flex flex-wrap items-center gap-1.5 min-w-0">
          {CUSTOMER_FILTER_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`t-chip ${filter === chip.id ? "t-chip-active" : ""}`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <CustomersListView
        customers={filteredCustomers}
        getCustomerWaHref={getCustomerWaHref}
        onSelectCustomer={setSelectedKey}
        onEditCustomer={handleOpenEdit}
        onDeleteCustomer={setDeleteTarget}
      />

      <CustomerHistoryDrawer
        customer={selectedCustomer}
        onClose={() => setSelectedKey(null)}
        onEdit={(c) => {
          setSelectedKey(null);
          handleOpenEdit(c);
        }}
      />

      <CustomerFormModal
        isOpen={formOpen}
        customer={editingCustomer}
        onClose={() => {
          setFormOpen(false);
          setEditingCustomer(null);
        }}
        onSubmit={handleSubmitCustomer}
        onLookupByPhone={crm.getCustomerByPhone}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar cliente"
        message={
          deleteTarget
            ? `¿Seguro que querés eliminar a "${deleteTarget.name}" del directorio de clientes?`
            : ""
        }
        confirmText="Eliminar"
        type="danger"
        isLoading={deleting}
      />

      <ToastContainer
        notifications={notifications}
        onClose={removeNotification}
      />
    </div>
  );
}

export default function CustomersManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <CustomersManagerInner />
    </Suspense>
  );
}
