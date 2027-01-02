"use client";

import { useId, useState } from "react";
import {
  FiActivity,
  FiBarChart2,
  FiDollarSign,
  FiDownload,
  FiPackage,
  FiShoppingCart,
  FiTrendingUp,
} from "react-icons/fi";
import {
  downloadServerCsv,
  type EntityCsvKind,
} from "@/features/reports/hooks/use-reports";
import type { ReportStats } from "@/features/reports/reports.types";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { formatCurrency } from "@/shared/utils/formatters";

const ENTITY_CSV_EXPORTS: ReadonlyArray<{
  kind: EntityCsvKind;
  label: string;
}> = [
  { kind: "orders", label: "Órdenes CSV" },
  { kind: "customers", label: "Clientes CSV" },
  { kind: "products", label: "Productos CSV" },
  { kind: "services", label: "Servicios CSV" },
  { kind: "quotes", label: "Presupuestos CSV" },
];

export interface ReportsPerformanceTabProps {
  stats: ReportStats;
}

export function ReportsPerformanceTab({ stats }: ReportsPerformanceTabProps) {
  const customFieldsId = useId();
  const [includeCustomFields, setIncludeCustomFields] = useState(false);
  const [downloadingKind, setDownloadingKind] = useState<EntityCsvKind | null>(
    null,
  );
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleEntityCsvDownload = async (kind: EntityCsvKind) => {
    setDownloadingKind(kind);
    setDownloadError(null);
    try {
      await downloadServerCsv(kind, { includeCustomFields });
    } catch (err) {
      setDownloadError(
        getErrorMessage(err, "No se pudo descargar el archivo CSV"),
      );
    } finally {
      setDownloadingKind(null);
    }
  };

  return (
    <div className="space-y-3 min-w-0">
      <section className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div
          data-card
          className="xl:col-span-5 t-card-deep rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiDollarSign className="size-4" />
              </span>
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Ingresos totales
              </h2>
            </div>
            <span className="t-badge h-7! px-3! text-[12px]! font-semibold! tabular-nums shrink-0">
              {stats.paymentRate.toFixed(1)}% cobrado
            </span>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <i className="t-tick h-7!" aria-hidden="true" />
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
              {formatCurrency(stats.totalRevenue)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-(--t-line)">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick h-3!" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-(--t-muted) truncate">
                  Cobrado
                </span>
              </div>
              <p className="mt-1 text-[14px] sm:text-[15px] font-semibold text-(--t-text) tabular-nums truncate">
                {formatCurrency(stats.paidRevenue)}
              </p>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick t-tick-muted h-3!" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-(--t-muted) truncate">
                  Pendiente
                </span>
              </div>
              <p className="mt-1 text-[14px] sm:text-[15px] font-semibold text-(--t-text) tabular-nums truncate">
                {formatCurrency(stats.pendingRevenue)}
              </p>
            </div>
          </div>
        </div>

        <div
          data-card
          className="xl:col-span-4 t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiShoppingCart className="size-4" />
              </span>
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Total de órdenes
              </h2>
            </div>
            <span className="t-badge tabular-nums shrink-0">
              {stats.completionRate.toFixed(0)}%
            </span>
          </div>

          <p className="text-[30px] sm:text-[34px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
            {stats.totalOrders.toLocaleString("es-AR")}
          </p>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-(--t-line)">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick t-tick-ink h-3!" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-(--t-muted) truncate">
                  Completadas
                </span>
              </div>
              <p className="mt-1 text-[14px] font-semibold text-(--t-text) tabular-nums">
                {stats.completedOrders}
              </p>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick h-3!" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-(--t-muted) truncate">
                  Pendientes
                </span>
              </div>
              <p className="mt-1 text-[14px] font-semibold text-(--t-text) tabular-nums">
                {stats.pendingOrders}
              </p>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <i className="t-tick t-tick-muted h-3!" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-(--t-muted) truncate">
                  Canceladas
                </span>
              </div>
              <p className="mt-1 text-[14px] font-semibold text-(--t-text) tabular-nums">
                {stats.cancelledOrders}
              </p>
            </div>
          </div>
        </div>

        <div
          data-card
          className="xl:col-span-3 t-card-accent rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="t-chead gap-2.5">
            <span className="t-disc">
              <FiTrendingUp className="size-4" />
            </span>
            <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
              Ticket promedio
            </h2>
          </div>

          <div className="min-w-0">
            <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
              {formatCurrency(stats.averageOrderValue)}
            </p>
            <p className="mt-2 text-[12px] font-medium text-(--t-muted)">
              Por orden completada
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div
          data-card
          className="xl:col-span-7 t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-4 min-w-0"
        >
          <div className="t-chead gap-2.5">
            <span className="t-disc">
              <FiActivity className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Resumen de rendimiento
              </h2>
              <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                Eficiencia operativa y conversión de cobros
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[18px] bg-(--t-card-2) p-4 space-y-2.5 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-medium text-(--t-muted) truncate">
                  Tasa de completación
                </p>
                <p className="text-[24px] font-semibold tracking-[-0.02em] text-(--t-text) tabular-nums shrink-0">
                  {stats.completionRate.toFixed(1)}%
                </p>
              </div>
              <div className="t-rank-bar">
                <i
                  style={{
                    width: `${Math.min(100, Math.max(0, stats.completionRate))}%`,
                  }}
                />
              </div>
              <p className="text-[12px] text-(--t-muted) tabular-nums">
                {stats.completedOrders} de {stats.totalOrders} órdenes
                completadas
              </p>
            </div>

            <div className="rounded-[18px] bg-(--t-card-2) p-4 space-y-2.5 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-medium text-(--t-muted) truncate">
                  Tasa de pago
                </p>
                <p className="text-[24px] font-semibold tracking-[-0.02em] text-(--t-text) tabular-nums shrink-0">
                  {stats.paymentRate.toFixed(1)}%
                </p>
              </div>
              <div className="t-rank-bar">
                <i
                  style={{
                    width: `${Math.min(100, Math.max(0, stats.paymentRate))}%`,
                  }}
                />
              </div>
              <p className="text-[12px] text-(--t-muted) tabular-nums">
                {formatCurrency(stats.paidRevenue)} de{" "}
                {formatCurrency(stats.totalRevenue)} cobrados
              </p>
            </div>
          </div>
        </div>

        <div
          data-card
          className="xl:col-span-5 t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-3 min-w-0"
        >
          <div className="t-chead gap-2.5">
            <span className="t-disc">
              <FiPackage className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Catálogo activo
              </h2>
              <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                Disponibilidad de productos y servicios
              </p>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="t-drow justify-between gap-3 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="t-disc">
                  <FiPackage className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                    Productos activos
                  </p>
                  <p className="text-[12px] text-(--t-muted) truncate">
                    {stats.lowStockProducts > 0
                      ? "Revisar reposición de inventario"
                      : "Stock sin alertas activas"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {stats.lowStockProducts > 0 && (
                  <span className="t-pill t-pill-dot t-pill-warn tabular-nums">
                    {stats.lowStockProducts} bajo
                  </span>
                )}
                <span className="text-[20px] font-semibold text-(--t-text) tabular-nums">
                  {stats.totalProducts.toLocaleString("es-AR")}
                </span>
              </div>
            </div>

            <div className="t-drow justify-between gap-3 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="t-disc">
                  <FiBarChart2 className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                    Servicios disponibles
                  </p>
                  <p className="text-[12px] text-(--t-muted) truncate">
                    Publicados para solicitud y agenda
                  </p>
                </div>
              </div>
              <span className="text-[20px] font-semibold text-(--t-text) tabular-nums shrink-0">
                {stats.totalServices.toLocaleString("es-AR")}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 space-y-4 min-w-0"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="t-chead gap-2.5 min-w-0">
            <span className="t-disc">
              <FiDownload className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Exportaciones de entidades (CSV)
              </h2>
              <p className="text-[12px] text-(--t-muted) mt-0.5">
                Descargá listados completos desde el servidor para análisis
                externo
              </p>
            </div>
          </div>

          <label
            htmlFor={customFieldsId}
            className="inline-flex items-center gap-2 text-[12.5px] font-medium text-(--t-text) cursor-pointer select-none shrink-0"
          >
            <input
              id={customFieldsId}
              type="checkbox"
              checked={includeCustomFields}
              onChange={(e) => setIncludeCustomFields(e.target.checked)}
              className="size-4 rounded border-(--t-line) accent-(--t-primary)"
            />
            <span>Incluir campos personalizados</span>
          </label>
        </div>

        {downloadError && (
          <div
            role="alert"
            className="rounded-[18px] bg-(--t-bad-soft) px-4 py-3 text-[12.5px] text-(--t-bad) flex flex-wrap items-center justify-between gap-2"
          >
            <span>{downloadError}</span>
            <button
              type="button"
              onClick={() => setDownloadError(null)}
              className="t-btn-ghost h-8 px-3 text-[12px]"
            >
              Cerrar
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {ENTITY_CSV_EXPORTS.map((item) => (
            <button
              key={item.kind}
              type="button"
              disabled={downloadingKind !== null}
              onClick={() => void handleEntityCsvDownload(item.kind)}
              className="t-btn disabled:opacity-50"
            >
              <FiDownload className="size-4" />
              {downloadingKind === item.kind ? "Generando…" : item.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
