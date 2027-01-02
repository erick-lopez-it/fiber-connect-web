"use client";

import { FiEdit2, FiMessageCircle, FiTrash2, FiUsers } from "react-icons/fi";
import { formatCurrency, getInitials } from "@/shared/utils/formatters";
import { type CustomerSummary, formatLastOrderDate } from "../customers.utils";

interface CustomersListViewProps {
  customers: CustomerSummary[];
  getCustomerWaHref: (customer: CustomerSummary) => string | null;
  onSelectCustomer: (key: string) => void;
  onEditCustomer?: (customer: CustomerSummary) => void;
  onDeleteCustomer?: (customer: CustomerSummary) => void;
}

export default function CustomersListView({
  customers,
  getCustomerWaHref,
  onSelectCustomer,
  onEditCustomer,
  onDeleteCustomer,
}: CustomersListViewProps) {
  if (customers.length === 0) {
    return (
      <div
        data-card
        className="t-card rounded-[22px] p-12 text-center space-y-2"
      >
        <FiUsers className="mx-auto text-(--t-faint) size-10" />
        <p className="text-[14px] text-(--t-muted)">
          No se encontraron clientes con los filtros actuales
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {customers.map((c) => {
          const waHref = getCustomerWaHref(c);
          return (
            <div
              key={c.key}
              data-card
              className="t-card rounded-[22px] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="rounded-full bg-(--t-card-3) text-(--t-text) text-[12px] font-bold flex items-center justify-center shrink-0 size-9">
                    {getInitials(c.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-(--t-text) truncate">
                      {c.name}
                    </p>
                    <p className="text-[12px] text-(--t-muted) truncate">
                      {c.phone || c.email || "Sin contacto"}
                    </p>
                  </div>
                </div>
                <span className="t-pill t-pill-neutral shrink-0">
                  {c.ordersCount} {c.ordersCount === 1 ? "orden" : "órdenes"}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-(--t-line) text-[13px]">
                <div>
                  <span className="text-(--t-muted)">Total: </span>
                  <span className="font-semibold text-(--t-text) tabular-nums">
                    {formatCurrency(c.totalSpent)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t-ibtn text-(--t-good)"
                      aria-label="Contactar por WhatsApp"
                    >
                      <FiMessageCircle className="size-4" />
                    </a>
                  )}
                  {onEditCustomer && (
                    <button
                      type="button"
                      onClick={() => onEditCustomer(c)}
                      className="t-ibtn"
                      aria-label="Editar cliente"
                    >
                      <FiEdit2 className="size-4" />
                    </button>
                  )}
                  {onDeleteCustomer && c.id && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomer(c)}
                      className="t-ibtn text-(--t-bad)"
                      aria-label="Eliminar cliente"
                    >
                      <FiTrash2 className="size-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectCustomer(c.key)}
                    className="t-btn-sm"
                  >
                    Historial
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div
        data-card
        className="hidden md:block t-card rounded-[22px] overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="t-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Contacto</th>
                <th className="fc-hide-md">Actividad</th>
                <th>Facturado</th>
                <th className="fc-hide-md">Saldo</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => {
                const waHref = getCustomerWaHref(c);
                return (
                  <tr key={c.key}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-full bg-(--t-card-3) text-(--t-text) text-[11px] font-bold flex items-center justify-center shrink-0 size-8">
                          {getInitials(c.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-(--t-text) truncate">
                            {c.name}
                          </p>
                          <p className="text-[11.5px] text-(--t-muted)">
                            Última: {formatLastOrderDate(c.lastOrderAt)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="text-[12.5px] space-y-0.5">
                        {c.phone && (
                          <p className="text-(--t-text)">{c.phone}</p>
                        )}
                        {c.email && (
                          <p className="text-(--t-muted) truncate max-w-52">
                            {c.email}
                          </p>
                        )}
                        {!c.phone && !c.email && (
                          <span className="text-(--t-faint)">—</span>
                        )}
                      </div>
                    </td>
                    <td className="fc-hide-md">
                      <span className="t-pill t-pill-neutral">
                        {c.ordersCount}{" "}
                        {c.ordersCount === 1 ? "orden" : "órdenes"}
                      </span>
                    </td>
                    <td className="font-semibold text-(--t-text) tabular-nums">
                      {formatCurrency(c.totalSpent)}
                    </td>
                    <td className="fc-hide-md">
                      {c.pendingAmount > 0 ? (
                        <span className="t-pill t-pill-warn tabular-nums">
                          {formatCurrency(c.pendingAmount)}
                        </span>
                      ) : c.ordersCount > 0 ? (
                        <span className="t-pill t-pill-good">Al día</span>
                      ) : (
                        <span className="t-pill t-pill-neutral">
                          Sin órdenes
                        </span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="t-btn-sm text-(--t-good)"
                            title="Contactar por WhatsApp"
                          >
                            <FiMessageCircle className="size-3.5" />
                            WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectCustomer(c.key)}
                          className="t-btn-sm"
                        >
                          Historial
                        </button>
                        {onEditCustomer && (
                          <button
                            type="button"
                            onClick={() => onEditCustomer(c)}
                            className="t-ibtn"
                            title="Editar cliente"
                            aria-label="Editar cliente"
                          >
                            <FiEdit2 className="size-4" />
                          </button>
                        )}
                        {onDeleteCustomer && c.id && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomer(c)}
                            className="t-ibtn text-(--t-bad)"
                            title="Eliminar cliente"
                            aria-label="Eliminar cliente"
                          >
                            <FiTrash2 className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
