"use client";

import { useState } from "react";
import {
  FiAlertCircle,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiPackage,
  FiPhone,
  FiSearch,
  FiTool,
} from "react-icons/fi";
import {
  orderTrackResponseSchema,
  type TrackedOrder,
} from "@/features/orders/orders.schemas";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiGet } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { isValidCellphone } from "@/shared/utils/form-validation";
import { formatCurrency } from "@/shared/utils/formatters";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmado",
  PROCESSING: "En proceso",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
};

export function OrderTracker() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrder | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOrder = orderNumber.trim();
    const cleanPhone = phone.trim();

    if (!cleanOrder) {
      setError("Ingresá el número de orden.");
      return;
    }
    if (!isValidCellphone(cleanPhone)) {
      setError("Ingresá un teléfono válido (entre 8 y 15 dígitos).");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const params = new URLSearchParams({
        orderNumber: cleanOrder,
        phone: cleanPhone,
      });
      const data = await apiGet<TrackedOrder>(
        `${API_CONFIG.ENDPOINTS.ORDERS_TRACK}?${params.toString()}`,
        {
          schema: orderTrackResponseSchema,
          credentials: "omit",
          skipAuthRefresh: true,
        },
      );
      setResult(data);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "No encontramos un pedido con ese número y teléfono.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-(--border-color) bg-(--background-secondary) p-5 sm:p-7 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="track-order-number"
              className="block text-sm font-semibold text-(--text) mb-1.5"
            >
              Número de orden
            </label>
            <div className="relative">
              <FiPackage
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-(--text-secondary)"
                aria-hidden="true"
              />
              <input
                id="track-order-number"
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="FC-1001"
                className="site-input w-full pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="track-phone"
              className="block text-sm font-semibold text-(--text) mb-1.5"
            >
              Teléfono de contacto
            </label>
            <div className="relative">
              <FiPhone
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-(--text-secondary)"
                aria-hidden="true"
              />
              <input
                id="track-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="11 2345-6789"
                className="site-input w-full pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
          >
            <FiAlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-(--primary) px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <FiSearch className="size-4" aria-hidden="true" />
            <span>{loading ? "Buscando..." : "Consultar estado"}</span>
          </button>
        </div>
      </form>

      {result && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-(--border-color) bg-(--background-secondary) p-5 sm:p-7 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--border-color) pb-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-(--text-secondary)">
                Orden #{result.orderNumber}
              </p>
              <h2 className="text-xl font-bold text-(--text) mt-0.5 flex items-center gap-2">
                {result.type === "SERVICE" ? (
                  <FiTool
                    className="size-5 text-(--primary)"
                    aria-hidden="true"
                  />
                ) : (
                  <FiPackage
                    className="size-5 text-(--primary)"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {result.type === "SERVICE"
                    ? result.serviceName || "Servicio técnico"
                    : "Compra de equipamiento"}
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                <FiClock className="size-3.5" aria-hidden="true" />
                {STATUS_LABELS[result.status] ?? result.status}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  result.isPaid
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                }`}
              >
                <FiCheckCircle className="size-3.5" aria-hidden="true" />
                {result.isPaid ? "Pagado" : "Pago pendiente"}
              </span>
            </div>
          </div>

          {result.type === "SERVICE" &&
            (result.preferredDate || result.preferredTime) && (
              <div className="flex items-center gap-2 text-sm text-(--text-secondary)">
                <FiCalendar
                  className="size-4 text-(--primary)"
                  aria-hidden="true"
                />
                <span>
                  Fecha solicitada:{" "}
                  <strong className="text-(--text)">
                    {result.preferredDate
                      ? new Date(result.preferredDate).toLocaleDateString(
                          "es-AR",
                        )
                      : "A coordinar"}
                    {result.preferredTime ? ` (${result.preferredTime})` : ""}
                  </strong>
                </span>
              </div>
            )}

          {result.items.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-(--text)">Detalle</h3>
              <ul className="divide-y divide-(--border-color) rounded-xl border border-(--border-color) bg-(--background)">
                {result.items.map((item) => (
                  <li
                    key={`${item.productName}-${item.quantity}`}
                    className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm"
                  >
                    <span className="text-(--text)">
                      {item.quantity}x {item.productName}
                    </span>
                    <span className="font-semibold text-(--text)">
                      {formatCurrency(item.subtotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-sm">
            <span className="text-(--text-secondary)">
              Registrado el{" "}
              {new Date(result.createdAt).toLocaleDateString("es-AR")}
            </span>
            {typeof result.total === "number" && result.total > 0 && (
              <span className="text-base font-bold text-(--text)">
                Total: {formatCurrency(result.total)}
              </span>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
