"use client";

import Link from "next/link";
import {
  FiAlertTriangle,
  FiClock,
  FiPackage,
  FiTrendingUp,
} from "react-icons/fi";
import type { UnifiedOrder } from "@/features/orders/orders.types";
import { formatCurrency } from "@/shared/utils/formatters";
import type { DashboardLowStockProduct } from "../dashboard.types";
import { formatRelativeTime } from "../dashboard-stats.utils";

interface DashboardBottomFeedsProps {
  recentOrders: UnifiedOrder[];
  lowStockList: DashboardLowStockProduct[];
  lowStockThreshold: number;
}

export function DashboardBottomFeeds({
  recentOrders,
  lowStockList,
  lowStockThreshold,
}: DashboardBottomFeedsProps) {
  return (
    <div className="grid grid-cols-1 gap-3.5 min-[1800px]:gap-4 md:grid-cols-2 h-full">
      <div
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between min-w-0"
      >
        <div className="flex-1 flex flex-col min-w-0">
          <div className="t-chead justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiClock className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                  Actividad reciente
                </h2>
                <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                  Últimas órdenes registradas
                </p>
              </div>
            </div>
            <Link href="/dashboard/orders" className="t-link shrink-0">
              Ver todas
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-2">
              <p className="text-[15px] min-[1800px]:text-[16px] font-semibold text-(--t-text)">
                Sin actividad reciente
              </p>
              <p className="mt-1 text-[13px] min-[1800px]:text-[14px] text-(--t-muted) max-w-[28ch]">
                Los últimos movimientos de órdenes aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="flex-1">
              {recentOrders.slice(0, 5).map((order) => (
                <Link
                  key={`feed-${order.type}-${order.id}`}
                  href="/dashboard/orders"
                  data-row
                  className="t-drow group min-w-0 rounded-xl px-1.5 -mx-1.5 transition-colors hover:bg-(--t-card-2)"
                >
                  <span className="size-8 rounded-full bg-(--t-card-3) text-(--t-text) flex items-center justify-center shrink-0">
                    {order.type === "PRODUCT" ? (
                      <FiPackage className="size-3.5" />
                    ) : (
                      <FiTrendingUp className="size-3.5" />
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-(--t-text) truncate group-hover:underline">
                      {order.customerName} · #{order.orderNumber}
                    </p>
                    <p className="text-[12.5px] text-(--t-muted) truncate">
                      {order.type === "PRODUCT" ? "Producto" : "Servicio"} ·{" "}
                      {order.total > 0
                        ? formatCurrency(order.total)
                        : "A cotizar"}{" "}
                      · {formatRelativeTime(order.createdAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between min-w-0"
      >
        <div className="flex-1 flex flex-col min-w-0">
          <div className="t-chead justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="t-disc">
                <FiAlertTriangle className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                  Control de inventario
                </h2>
                <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                  Mínimo configurado: {lowStockThreshold} u.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/products?filter=low-stock"
              className="t-link shrink-0"
            >
              Catálogo
            </Link>
          </div>

          {lowStockList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-2">
              <p className="text-[15px] min-[1800px]:text-[16px] font-semibold text-(--t-text)">
                Sin alertas de stock bajo
              </p>
              <p className="mt-1 text-[13px] min-[1800px]:text-[14px] text-(--t-muted) max-w-[30ch]">
                Todos los productos superan el mínimo configurado.
              </p>
            </div>
          ) : (
            <div className="flex-1">
              {lowStockList.slice(0, 5).map((product) => {
                const initials = product.name.slice(0, 2).toUpperCase();
                return (
                  <div
                    key={product.id}
                    data-row
                    className="t-drow justify-between min-w-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="rounded-full bg-(--t-card-3) text-(--t-text) text-[11.5px] font-bold flex items-center justify-center shrink-0 size-8">
                        {initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-(--t-text) truncate">
                          {product.name}
                        </p>
                        <p className="text-[12.5px] text-(--t-muted) truncate">
                          {product.stock === 0
                            ? "Sin unidades disponibles"
                            : `${product.stock} unidades restantes`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[12px] font-bold tabular-nums whitespace-nowrap ${
                          product.stock === 0
                            ? "text-(--t-bad)"
                            : "text-(--t-warn)"
                        }`}
                      >
                        {product.stock} u.
                      </span>
                      <Link
                        href="/dashboard/products?filter=low-stock"
                        className="t-btn-sm whitespace-nowrap"
                      >
                        Reponer
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
