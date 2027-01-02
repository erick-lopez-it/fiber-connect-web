"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  FiArrowUpRight,
  FiCreditCard,
  FiPackage,
  FiTool,
} from "react-icons/fi";
import type { ReportsSummaryResponse } from "@/features/reports/hooks/use-reports";
import { formatCurrency } from "@/shared/utils/formatters";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  TRANSFERENCIA: "Transferencia",
  TARJETA_CREDITO: "Tarjeta de crédito",
  TARJETA_DEBITO: "Tarjeta de débito",
  EFECTIVO: "Efectivo",
  SIN_ESPECIFICAR: "Sin definir",
};

export interface ReportsBreakdownCardsProps {
  summary: ReportsSummaryResponse | null;
}

export function ReportsBreakdownCards({ summary }: ReportsBreakdownCardsProps) {
  const paymentBreakdown = useMemo(() => {
    const list = summary?.byPaymentMethod ?? [];
    return list
      .map((item) => ({
        label: PAYMENT_METHOD_LABELS[item.paymentMethod] ?? item.paymentMethod,
        count: item.count,
        amount: item.total,
      }))
      .sort((a, b) => b.count - a.count);
  }, [summary]);

  const topServices = useMemo(() => {
    const list = summary?.topServices ?? [];
    return list.slice(0, 5).map((svc) => ({
      name: svc.serviceName,
      count: svc.count,
      revenue: svc.revenue,
    }));
  }, [summary]);

  const topProducts = useMemo(
    () => (summary?.topProducts ?? []).slice(0, 5),
    [summary],
  );

  return (
    <>
      <section className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div
          data-card
          className="xl:col-span-5 t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-4 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiCreditCard className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                  Métodos de pago
                </h2>
                <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                  Órdenes activas y completadas
                </p>
              </div>
            </div>
            <span className="t-badge tabular-nums shrink-0">
              {paymentBreakdown.length}
            </span>
          </div>

          {paymentBreakdown.length === 0 ? (
            <p className="text-[13px] text-(--t-muted) py-4">
              Sin datos de pago registrados
            </p>
          ) : (
            <div className="space-y-3">
              {paymentBreakdown.map((item) => {
                const maxCount = Math.max(1, paymentBreakdown[0].count);
                const pct = Math.round((item.count / maxCount) * 100);
                return (
                  <div key={item.label} className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-(--t-text) truncate">
                        {item.label}
                      </span>
                      <span className="text-(--t-muted) tabular-nums shrink-0">
                        {item.count} · {formatCurrency(item.amount)}
                      </span>
                    </div>
                    <div className="t-rank-bar">
                      <i style={{ width: `${Math.max(6, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div
          data-card
          className="xl:col-span-7 t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-3 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiTool className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                  Servicios más solicitados
                </h2>
                <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                  Servicios con mayor demanda en el período
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/schedule"
              aria-label="Ver agenda de servicios"
              className="size-9 rounded-full bg-(--t-card-2) flex items-center justify-center text-(--t-text) shrink-0 transition-colors hover:bg-(--t-hover)"
            >
              <FiArrowUpRight className="size-4" />
            </Link>
          </div>

          {topServices.length === 0 ? (
            <p className="text-[13px] text-(--t-muted) py-4">
              Sin solicitudes de servicio registradas
            </p>
          ) : (
            <div className="flex flex-col">
              {topServices.map((svc, idx) => (
                <div
                  key={svc.name}
                  className="t-drow justify-between gap-3 min-w-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="t-badge tabular-nums shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-[13.5px] font-semibold text-(--t-text) truncate">
                      {svc.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="t-pill t-pill-neutral tabular-nums">
                      {svc.count}{" "}
                      {svc.count === 1 ? "solicitud" : "solicitudes"}
                    </span>
                    {svc.revenue > 0 && (
                      <span className="text-[12.5px] font-semibold text-(--t-text) tabular-nums hidden sm:inline">
                        {formatCurrency(svc.revenue)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {topProducts.length > 0 && (
        <section
          data-card
          className="t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-3 min-w-0"
        >
          <div className="t-chead justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiPackage className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                  Productos más vendidos
                </h2>
                <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                  Unidades e ingresos acumulados en el período
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/products"
              aria-label="Ver catálogo de productos"
              className="size-9 rounded-full bg-(--t-card-2) flex items-center justify-center text-(--t-text) shrink-0 transition-colors hover:bg-(--t-hover)"
            >
              <FiArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="flex flex-col">
            {topProducts.map((prod, idx) => (
              <div
                key={prod.productId}
                className="t-drow justify-between gap-3 min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="t-badge tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-[13.5px] font-semibold text-(--t-text) truncate">
                    {prod.productName}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-[12.5px]">
                  <span className="t-pill t-pill-neutral tabular-nums">
                    {prod.units} u.
                  </span>
                  <span className="font-semibold text-(--t-text) tabular-nums">
                    {formatCurrency(prod.revenue)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
