"use client";

import { Fragment } from "react";
import { FiCheck, FiEye, FiX } from "react-icons/fi";
import { formatCurrency } from "@/shared/utils/formatters";
import type { OrderDayGroup } from "../hooks/use-orders-manager";
import type { UnifiedOrder } from "../orders.types";
import OrderRow from "./order-row";

interface OrdersListViewProps {
  filteredOrders: UnifiedOrder[];
  groupedByDay: OrderDayGroup[];
  selectedKeys: Set<string>;
  allVisibleSelected: boolean;
  onToggleSelect: (key: string) => void;
  onToggleSelectAll: () => void;
  onViewDetails: (order: UnifiedOrder) => void;
  onStatusChange: (order: UnifiedOrder, status: string) => void;
  onPaymentToggle: (order: UnifiedOrder, isPaid: boolean) => void;
  onWhatsappSent: (orderId: string) => void;
  getStatusLabel: (order: UnifiedOrder) => string;
}

export default function OrdersListView({
  filteredOrders,
  groupedByDay,
  selectedKeys,
  allVisibleSelected,
  onToggleSelect,
  onToggleSelectAll,
  onViewDetails,
  onStatusChange,
  onPaymentToggle,
  onWhatsappSent,
  getStatusLabel,
}: OrdersListViewProps) {
  return (
    <>
      <div className="space-y-3 md:hidden">
        {filteredOrders.length === 0 ? (
          <div className="t-card rounded-[22px] p-10 text-center text-(--t-muted)">
            No hay órdenes que coincidan con los filtros
          </div>
        ) : (
          filteredOrders.map((order) => {
            const key = `${order.type}-${order.id}`;
            return (
              <div
                key={key}
                data-card
                className="t-card rounded-[22px] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedKeys.has(key)}
                      onChange={() => onToggleSelect(key)}
                      aria-label={`Seleccionar orden #${order.orderNumber}`}
                      className="mt-1 size-4 rounded accent-(--t-primary) cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onViewDetails(order)}
                        className="text-[14px] font-semibold text-(--t-text) hover:text-(--t-primary-ink)"
                      >
                        #{order.orderNumber}
                      </button>
                      <p className="text-[13px] font-medium text-(--t-text) truncate">
                        {order.customerName}
                      </p>
                      <p className="text-[11.5px] text-(--t-muted)">
                        {order.type === "PRODUCT" ? "Producto" : "Servicio"} ·{" "}
                        {new Date(order.createdAt).toLocaleDateString("es-AR")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[14px] font-semibold text-(--t-text) tabular-nums">
                      {order.total > 0
                        ? formatCurrency(order.total)
                        : "A cotizar"}
                    </p>
                    <span
                      className={`t-pill t-pill-dot mt-1 ${
                        order.isPaid ? "t-pill-good" : "t-pill-neutral"
                      }`}
                    >
                      {order.isPaid ? "Pagado" : "Pendiente"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-(--t-line)">
                  <span className="t-pill t-pill-neutral">
                    {getStatusLabel(order)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onViewDetails(order)}
                      className="t-btn-sm"
                    >
                      <FiEye className="size-3.5" />
                      Ver
                    </button>
                    {order.status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={() => onStatusChange(order, "COMPLETED")}
                          className="rounded-lg flex items-center justify-center text-(--t-good) size-8 hover:bg-(--t-good-soft)"
                          aria-label="Completar"
                        >
                          <FiCheck className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onStatusChange(order, "CANCELLED")}
                          className="rounded-lg flex items-center justify-center text-(--t-bad) size-8 hover:bg-(--t-bad-soft)"
                          aria-label="Cancelar"
                        >
                          <FiX className="size-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div
        data-card
        className="hidden md:block t-card rounded-[22px] overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="t-table">
            <thead>
              <tr>
                <th className="w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={onToggleSelectAll}
                    aria-label="Seleccionar todas las órdenes"
                    className="size-4 rounded accent-(--t-primary) cursor-pointer"
                  />
                </th>
                <th>Orden</th>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Pago</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {groupedByDay.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 text-center text-(--t-muted)"
                  >
                    No hay órdenes que coincidan con los filtros
                  </td>
                </tr>
              ) : (
                groupedByDay.map((group) => (
                  <Fragment key={group.label}>
                    <tr className="t-day-row">
                      <td colSpan={8}>{group.label}</td>
                    </tr>
                    {group.items.map((order) => (
                      <OrderRow
                        key={`${order.type}-${order.id}`}
                        order={order}
                        selected={selectedKeys.has(`${order.type}-${order.id}`)}
                        onToggleSelect={onToggleSelect}
                        onViewDetails={onViewDetails}
                        onStatusChange={onStatusChange}
                        onPaymentToggle={onPaymentToggle}
                        onWhatsappSent={onWhatsappSent}
                        getStatusLabel={getStatusLabel}
                      />
                    ))}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
