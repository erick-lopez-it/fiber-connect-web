"use client";

import { useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiPackage,
  FiSettings,
  FiX,
} from "react-icons/fi";
import { formatCurrency } from "@/shared/utils/formatters";
import type { UnifiedOrder } from "../orders.types";

interface OrderKanbanProps {
  orders: UnifiedOrder[];
  onViewDetails: (order: UnifiedOrder) => void;
  onStatusChange: (order: UnifiedOrder, newStatus: string) => void;
}

const COLUMNS = [
  {
    id: "PENDING",
    title: "Pendientes",
    subtitle: "Esperando preparación",
    dotColor: "var(--t-warn)",
    prevStatus: null,
    prevLabel: null,
    nextStatus: "PROCESSING",
    nextLabel: "Pasar a en proceso",
  },
  {
    id: "PROCESSING",
    title: "En proceso",
    subtitle: "En preparación o curso",
    dotColor: "var(--t-cobalt)",
    prevStatus: "PENDING",
    prevLabel: "Volver a pendiente",
    nextStatus: "COMPLETED",
    nextLabel: "Marcar completada",
  },
  {
    id: "COMPLETED",
    title: "Completadas",
    subtitle: "Finalizadas y entregadas",
    dotColor: "var(--t-good)",
    prevStatus: "PROCESSING",
    prevLabel: "Volver a en proceso",
    nextStatus: null,
    nextLabel: null,
  },
] as const;

export default function OrderKanban({
  orders,
  onViewDetails,
  onStatusChange,
}: OrderKanbanProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const moveOrder = (
    order: UnifiedOrder,
    targetStatus: string,
    targetLabel: string,
  ) => {
    setAnnouncement(
      `Orden #${order.orderNumber} movida a ${targetLabel.toLowerCase()}.`,
    );
    onStatusChange(order, targetStatus);
  };

  const getColumnOrders = (colId: string) => {
    if (colId === "PROCESSING") {
      return orders.filter(
        (o) => o.status === "PROCESSING" || o.status === "CONFIRMED",
      );
    }
    return orders.filter((o) => o.status === colId);
  };

  return (
    <div className="space-y-3.5">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <div className="t-card rounded-[22px] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-[12.5px] text-(--t-muted)">
        <span className="font-medium text-(--t-text)">
          Arrastrá una orden entre columnas o usá los controles rápidos para
          actualizar su estado.
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[12px]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-full bg-(--t-warn)"
              aria-hidden="true"
            />
            Pago pendiente
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2 rounded-full bg-(--t-good)"
              aria-hidden="true"
            />
            Pagado
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 items-start md:grid-cols-2 xl:grid-cols-3">
        {COLUMNS.map((col) => {
          const colOrders = getColumnOrders(col.id);
          const colTotal = colOrders.reduce((acc, o) => acc + o.total, 0);
          const isOver = dragOverCol === col.id;

          return (
            <section
              key={col.id}
              aria-label={col.title}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.id);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const raw = e.dataTransfer.getData("text/plain");
                if (!raw) return;
                const dropped = orders.find((o) => `${o.type}-${o.id}` === raw);
                if (dropped && dropped.status !== col.id) {
                  moveOrder(dropped, col.id, col.title);
                }
                setDraggingId(null);
              }}
              className={`rounded-[22px] p-4 transition-all min-h-85 space-y-3 min-w-0 ${
                isOver
                  ? "shadow-[inset_0_0_0_2px_var(--t-primary)] bg-(--t-primary-soft)"
                  : "bg-(--t-card-2) shadow-[inset_0_0_0_1px_var(--t-line)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-(--t-line)">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full shrink-0 size-2"
                      style={{ backgroundColor: col.dotColor }}
                      aria-hidden="true"
                    />
                    <h2 className="text-[14.5px] font-semibold text-(--t-text) truncate">
                      {col.title}
                    </h2>
                  </div>
                  <p className="text-[18px] font-semibold tracking-[-0.02em] text-(--t-text) tabular-nums mt-1">
                    {formatCurrency(colTotal)}
                  </p>
                </div>
                <span className="t-badge tabular-nums shrink-0">
                  {colOrders.length}
                </span>
              </div>

              {colOrders.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-(--t-line-2) py-10 text-center text-[12.5px] text-(--t-muted)">
                  Sin órdenes en esta columna
                </div>
              ) : (
                <ul className="space-y-2.5 list-none p-0 m-0">
                  {colOrders.map((order) => {
                    const dragKey = `${order.type}-${order.id}`;
                    const isDragging = draggingId === dragKey;

                    return (
                      <li
                        key={dragKey}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", dragKey);
                          setDraggingId(dragKey);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverCol(null);
                        }}
                        className={`t-dl-card rounded-[16px] p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing ${
                          !order.isPaid
                            ? "border-l-[3px] border-l-(--t-warn)"
                            : "border-l-[3px] border-l-(--t-good)"
                        } ${isDragging ? "opacity-70" : ""}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onViewDetails(order)}
                            className="text-[13.5px] font-bold text-(--t-text) cursor-pointer hover:text-(--t-primary-ink) hover:underline"
                          >
                            #{order.orderNumber}
                          </button>
                          <span className="text-[11.5px] text-(--t-muted) tabular-nums">
                            {new Date(order.createdAt).toLocaleTimeString(
                              "es-AR",
                              { hour: "2-digit", minute: "2-digit" },
                            )}
                          </span>
                        </div>

                        <div>
                          <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                            {order.customerName}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="t-pill t-pill-neutral h-5 px-2 text-[11px]">
                              {order.type === "PRODUCT" ? (
                                <FiPackage className="size-3" />
                              ) : (
                                <FiSettings className="size-3" />
                              )}
                              {order.type === "PRODUCT"
                                ? "Producto"
                                : "Servicio"}
                            </span>
                            {!order.isPaid && (
                              <span className="t-pill t-pill-warn h-5 px-2 text-[10.5px]">
                                Sin pagar
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-(--t-line)">
                          <span className="text-[14px] font-semibold text-(--t-text) tabular-nums">
                            {order.total > 0
                              ? formatCurrency(order.total)
                              : "A cotizar"}
                          </span>

                          <div className="flex items-center gap-1">
                            {col.prevStatus && col.prevLabel && (
                              <button
                                type="button"
                                onClick={() =>
                                  moveOrder(
                                    order,
                                    col.prevStatus,
                                    col.prevLabel,
                                  )
                                }
                                title={`${col.prevLabel} (#${order.orderNumber})`}
                                aria-label={`${col.prevLabel} orden #${order.orderNumber}`}
                                className="rounded-[9px] bg-(--t-card-2) text-(--t-text) flex items-center justify-center transition-colors cursor-pointer size-7 hover:bg-(--t-well)"
                              >
                                <FiArrowLeft className="size-3.5" />
                              </button>
                            )}
                            {col.id !== "COMPLETED" && (
                              <button
                                type="button"
                                onClick={() =>
                                  moveOrder(order, "CANCELLED", "Cancelada")
                                }
                                title={`Cancelar orden #${order.orderNumber}`}
                                aria-label={`Cancelar orden #${order.orderNumber}`}
                                className="rounded-[9px] bg-(--t-card-2) text-(--t-bad) flex items-center justify-center transition-colors cursor-pointer size-7 hover:bg-(--t-bad-soft)"
                              >
                                <FiX className="size-3.5" />
                              </button>
                            )}
                            {col.nextStatus && col.nextLabel && (
                              <button
                                type="button"
                                onClick={() =>
                                  moveOrder(
                                    order,
                                    col.nextStatus,
                                    col.nextLabel,
                                  )
                                }
                                title={`${col.nextLabel} (#${order.orderNumber})`}
                                aria-label={`${col.nextLabel} orden #${order.orderNumber}`}
                                className="rounded-[9px] bg-(--t-card-2) text-(--t-text) flex items-center justify-center transition-colors cursor-pointer size-7 hover:bg-(--t-primary) hover:text-(--t-on-primary)"
                              >
                                <FiArrowRight className="size-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
