"use client";

import { FiEdit2, FiMail, FiMapPin, FiPhone, FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import { formatCurrency, getInitials } from "@/shared/utils/formatters";
import type { CustomerSummary } from "../customers.utils";

interface CustomerHistoryDrawerProps {
  customer: CustomerSummary | null;
  onClose: () => void;
  onEdit?: (customer: CustomerSummary) => void;
}

export default function CustomerHistoryDrawer({
  customer,
  onClose,
  onEdit,
}: CustomerHistoryDrawerProps) {
  return (
    <ModalDialog
      isOpen={Boolean(customer)}
      onClose={onClose}
      variant="drawer"
      ariaLabel={customer ? `Historial de ${customer.name}` : undefined}
    >
      {customer && (
        <aside className="t-drawer">
          <div className="flex items-center justify-between px-6 py-4 border-b border-(--t-line)">
            <div className="flex items-center gap-3 min-w-0">
              <span className="rounded-full bg-(--t-card-3) text-(--t-text) text-[13px] font-bold flex items-center justify-center shrink-0 size-10">
                {getInitials(customer.name)}
              </span>
              <div className="min-w-0">
                <h2 className="text-[17px] font-semibold text-(--t-text) truncate">
                  {customer.name}
                </h2>
                <p className="text-[12px] text-(--t-muted)">
                  {customer.ordersCount}{" "}
                  {customer.ordersCount === 1 ? "orden" : "órdenes"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(customer)}
                  className="t-ibtn"
                  aria-label="Editar cliente"
                  title="Editar cliente"
                >
                  <FiEdit2 className="size-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="t-ibtn"
                aria-label="Cerrar"
              >
                <FiX className="size-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="rounded-2xl bg-(--t-card-2) p-4 space-y-2 text-[13px]">
              {customer.phone && (
                <p className="flex items-center gap-2 text-(--t-text)">
                  <FiPhone className="text-(--t-muted) size-4 shrink-0" />
                  <span>{customer.phone}</span>
                </p>
              )}
              {customer.email && (
                <p className="flex items-center gap-2 text-(--t-text)">
                  <FiMail className="text-(--t-muted) size-4 shrink-0" />
                  <span className="truncate">{customer.email}</span>
                </p>
              )}
              {customer.address && (
                <p className="flex items-center gap-2 text-(--t-text)">
                  <FiMapPin className="text-(--t-muted) size-4 shrink-0" />
                  <span>{customer.address}</span>
                </p>
              )}
            </div>

            {customer.notes && (
              <div className="rounded-2xl bg-(--t-card-2) p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-(--t-faint)">
                  Notas internas
                </p>
                <p className="text-[13px] text-(--t-text) leading-relaxed whitespace-pre-wrap">
                  {customer.notes}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-(--t-card-2) p-3.5">
                <p className="text-[11.5px] font-semibold text-(--t-muted)">
                  Facturado
                </p>
                <p className="text-[18px] font-semibold text-(--t-text) tabular-nums mt-1">
                  {formatCurrency(customer.totalSpent)}
                </p>
              </div>
              <div className="rounded-2xl bg-(--t-card-2) p-3.5">
                <p className="text-[11.5px] font-semibold text-(--t-muted)">
                  Saldo pendiente
                </p>
                <p
                  className={`text-[18px] font-semibold tabular-nums mt-1 ${
                    customer.pendingAmount > 0
                      ? "text-(--t-warn)"
                      : "text-(--t-text)"
                  }`}
                >
                  {formatCurrency(customer.pendingAmount)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold tracking-[0.07em] uppercase text-(--t-faint) mb-2.5">
                Historial de órdenes
              </p>
              {customer.orders.length === 0 ? (
                <p className="rounded-2xl bg-(--t-card-2) px-4 py-4 text-[13px] text-(--t-muted)">
                  Todavía no registra órdenes asociadas.
                </p>
              ) : (
                <div className="space-y-2">
                  {customer.orders.map((ord) => (
                    <div
                      key={`${ord.type}-${ord.id}`}
                      className="rounded-2xl bg-(--t-card-2) px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-(--t-text)">
                          #{ord.orderNumber} ·{" "}
                          {ord.type === "PRODUCT" ? "Producto" : "Servicio"}
                        </p>
                        <p className="text-[12px] text-(--t-muted)">
                          {new Date(ord.createdAt).toLocaleDateString("es-AR")}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[13.5px] font-semibold text-(--t-text) tabular-nums">
                          {ord.total > 0
                            ? formatCurrency(ord.total)
                            : "A cotizar"}
                        </p>
                        <span
                          className={`t-pill t-pill-dot mt-1 ${
                            ord.isPaid ? "t-pill-good" : "t-pill-neutral"
                          }`}
                        >
                          {ord.isPaid ? "Pagado" : "Pendiente"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      )}
    </ModalDialog>
  );
}
