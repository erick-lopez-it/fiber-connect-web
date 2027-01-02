"use client";

import { useId, useState } from "react";
import { FiDatabase, FiDownload, FiFileText, FiGrid } from "react-icons/fi";
import type { CustomerSummary } from "@/features/customers/customers.utils";
import { useCustomers } from "@/features/customers/hooks/use-customers";
import { useProductOrders } from "@/features/orders/hooks/use-product-orders";
import { useServiceOrders } from "@/features/orders/hooks/use-service-orders";
import type {
  ProductOrder,
  ServiceOrder,
} from "@/features/orders/orders.types";
import { useProducts } from "@/features/products/hooks/use-products";
import type { Product } from "@/features/products/products.types";
import { useServices } from "@/features/services/hooks/use-services";
import type { Service } from "@/features/services/services.types";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  downloadServerExport,
  type ExportFormat,
  type ServerExportKind,
} from "@/shared/utils/server-export";

type EntityExportKind = Exclude<ServerExportKind, "audit">;

interface DataExportTabContentProps {
  canViewProducts: boolean;
  canViewServices: boolean;
  canViewOrders: boolean;
  canViewCustomers: boolean;
  canViewQuotes: boolean;
  products: Product[];
  services: Service[];
  totalOrdersCount: number;
  customers: CustomerSummary[];
}

interface ExportEntityRow {
  kind: EntityExportKind;
  label: string;
  count?: number;
  visible: boolean;
}

function DataExportTabContent({
  canViewProducts,
  canViewServices,
  canViewOrders,
  canViewCustomers,
  canViewQuotes,
  products,
  services,
  totalOrdersCount,
  customers,
}: DataExportTabContentProps) {
  const customFieldsId = useId();
  const [includeCustomFields, setIncludeCustomFields] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleServerExport = async (
    kind: EntityExportKind,
    format: ExportFormat,
  ) => {
    const key = `${kind}:${format}`;
    setDownloadingKey(key);
    setDownloadError(null);
    try {
      await downloadServerExport(kind, format, { includeCustomFields });
    } catch (err) {
      setDownloadError(
        getErrorMessage(
          err,
          `No se pudo descargar el archivo ${format === "xlsx" ? "Excel" : "CSV"}`,
        ),
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const allRows: ExportEntityRow[] = [
    {
      kind: "orders",
      label: "Órdenes",
      count: totalOrdersCount,
      visible: canViewOrders,
    },
    {
      kind: "customers",
      label: "Clientes",
      count: customers.length,
      visible: canViewCustomers,
    },
    {
      kind: "products",
      label: "Productos",
      count: products.length,
      visible: canViewProducts,
    },
    {
      kind: "services",
      label: "Servicios",
      count: services.length,
      visible: canViewServices,
    },
    {
      kind: "quotes",
      label: "Presupuestos",
      visible: canViewQuotes,
    },
  ];
  const rows = allRows.filter((row) => row.visible);

  return (
    <div className="@container space-y-3">
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-12 items-start">
        <section
          data-card
          className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-4 @2xl:col-span-5"
        >
          <div className="t-chead">
            <span className="t-disc">
              <FiDatabase className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
                Registros del sistema
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Resumen de registros actuales
              </p>
            </div>
          </div>

          <dl className="text-[13.5px]">
            {canViewProducts && (
              <div className="t-drow justify-between">
                <dt className="flex items-center gap-2.5 min-w-0 text-(--t-muted)">
                  <span
                    className={`t-tick ${products.length === 0 ? "t-tick-muted" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">Productos</span>
                </dt>
                <dd className="t-badge tabular-nums shrink-0">
                  {products.length}
                </dd>
              </div>
            )}
            {canViewServices && (
              <div className="t-drow justify-between">
                <dt className="flex items-center gap-2.5 min-w-0 text-(--t-muted)">
                  <span
                    className={`t-tick ${services.length === 0 ? "t-tick-muted" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">Servicios</span>
                </dt>
                <dd className="t-badge tabular-nums shrink-0">
                  {services.length}
                </dd>
              </div>
            )}
            {canViewOrders && (
              <div className="t-drow justify-between">
                <dt className="flex items-center gap-2.5 min-w-0 text-(--t-muted)">
                  <span
                    className={`t-tick ${totalOrdersCount === 0 ? "t-tick-muted" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">Órdenes totales</span>
                </dt>
                <dd className="t-badge tabular-nums shrink-0">
                  {totalOrdersCount}
                </dd>
              </div>
            )}
            {canViewCustomers && (
              <div className="t-drow justify-between">
                <dt className="flex items-center gap-2.5 min-w-0 text-(--t-muted)">
                  <span
                    className={`t-tick ${customers.length === 0 ? "t-tick-muted" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">Clientes identificados</span>
                </dt>
                <dd className="t-badge tabular-nums shrink-0">
                  {customers.length}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section
          data-card
          className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-4 @2xl:col-span-7"
        >
          <div className="t-chead">
            <span className="t-disc">
              <FiDownload className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
                Exportación rápida
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Descargá planillas en Excel o CSV
              </p>
            </div>
          </div>

          <div className="t-toggle-box">
            <label
              htmlFor={customFieldsId}
              className="min-w-0 cursor-pointer select-none"
            >
              <span className="block text-[13px] font-semibold text-(--t-text)">
                Incluir campos personalizados
              </span>
              <span className="block text-[11.5px] text-(--t-muted)">
                Agrega columnas adicionales definidas en cada módulo
              </span>
            </label>
            <button
              id={customFieldsId}
              type="button"
              role="switch"
              aria-checked={includeCustomFields}
              data-checked={includeCustomFields ? "true" : "false"}
              onClick={() => setIncludeCustomFields((prev) => !prev)}
              className="t-switch"
            >
              <span className="t-switch-thumb" />
            </button>
          </div>

          {downloadError && (
            <div
              role="alert"
              className="rounded-[14px] border border-current/20 bg-(--t-bad-soft) px-3.5 py-2.5 text-[12px] text-(--t-bad) flex flex-wrap items-center justify-between gap-2"
            >
              <span className="min-w-0">{downloadError}</span>
              <button
                type="button"
                onClick={() => setDownloadError(null)}
                className="t-btn-ghost h-7 px-2.5 text-[11.5px]"
              >
                Cerrar
              </button>
            </div>
          )}

          <div>
            {rows.map((row) => {
              const isXlsxLoading = downloadingKey === `${row.kind}:xlsx`;
              const isCsvLoading = downloadingKey === `${row.kind}:csv`;
              const isBusy = downloadingKey !== null;

              return (
                <div
                  key={row.kind}
                  className="t-drow flex-wrap justify-between gap-y-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                        {row.label}
                      </p>
                      {typeof row.count === "number" && (
                        <span className="t-badge tabular-nums shrink-0">
                          {row.count}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleServerExport(row.kind, "xlsx")}
                      className="t-btn h-8 px-3 text-[12px] gap-1.5"
                    >
                      <FiGrid className="size-3.5" />
                      <span>{isXlsxLoading ? "Generando…" : "Excel"}</span>
                      {!isXlsxLoading && <FiDownload className="size-3" />}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleServerExport(row.kind, "csv")}
                      className="t-btn-sm h-8 px-3 text-[12px] gap-1.5"
                    >
                      <FiFileText className="size-3.5" />
                      <span>{isCsvLoading ? "…" : "CSV"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function DataExportTabWithCustomers({
  productOrders,
  serviceOrders,
  ...rest
}: Omit<DataExportTabContentProps, "customers"> & {
  productOrders: ProductOrder[];
  serviceOrders: ServiceOrder[];
}) {
  const { customers } = useCustomers(productOrders, serviceOrders);
  return <DataExportTabContent {...rest} customers={customers} />;
}

export function DataExportTab() {
  const { user } = useSession();
  const { canAccess } = useRolePermissions();

  const canViewProducts = canAccess(user?.role, "products");
  const canViewServices = canAccess(user?.role, "services");
  const canViewOrders = canAccess(user?.role, "orders");
  const canViewCustomers = canAccess(user?.role, "customers_whatsapp");
  const canViewQuotes = canAccess(user?.role, "quotes");

  const { products } = useProducts({ autoFetch: canViewProducts });
  const { services } = useServices({ autoFetch: canViewServices });
  const { orders: productOrders } = useProductOrders({
    autoFetch: canViewOrders,
  });
  const { orders: serviceOrders } = useServiceOrders({
    autoFetch: canViewOrders,
  });

  const totalOrdersCount = canViewOrders
    ? (productOrders?.length ?? 0) + (serviceOrders?.length ?? 0)
    : 0;

  if (canViewCustomers) {
    return (
      <DataExportTabWithCustomers
        canViewProducts={canViewProducts}
        canViewServices={canViewServices}
        canViewOrders={canViewOrders}
        canViewCustomers={canViewCustomers}
        canViewQuotes={canViewQuotes}
        products={products ?? []}
        services={services ?? []}
        totalOrdersCount={totalOrdersCount}
        productOrders={productOrders ?? []}
        serviceOrders={serviceOrders ?? []}
      />
    );
  }

  return (
    <DataExportTabContent
      canViewProducts={canViewProducts}
      canViewServices={canViewServices}
      canViewOrders={canViewOrders}
      canViewCustomers={false}
      canViewQuotes={canViewQuotes}
      products={products ?? []}
      services={services ?? []}
      totalOrdersCount={totalOrdersCount}
      customers={[]}
    />
  );
}
