"use client";

import {
  FiCheck,
  FiExternalLink,
  FiMail,
  FiMapPin,
  FiMessageCircle,
  FiPhone,
  FiX,
} from "react-icons/fi";
import type {
  ServiceOrder,
  ServiceOrderStatus,
} from "@/features/orders/orders.types";
import { getServiceOrderStatusLabel } from "@/features/orders/orders.utils";
import ModalDialog from "@/shared/ui/modal-dialog";
import { formatCurrency } from "@/shared/utils/formatters";
import { moneyToNumber } from "@/shared/utils/money";
import {
  DRAWER_STATUS_ACTIONS,
  getStatusPillClass,
  type RescheduleFormInput,
} from "../schedule.types";
import { buildGoogleMapsUrl } from "../schedule.utils";
import { ScheduleRescheduleForm } from "./schedule-reschedule-form";

interface ScheduleDetailDrawerProps {
  selectedOrder: ServiceOrder | null;
  updatingId: string | null;
  isRescheduling: boolean;
  onClose: () => void;
  onReschedule: (
    order: ServiceOrder,
    input: RescheduleFormInput,
  ) => Promise<void>;
  onPaymentToggle: (order: ServiceOrder) => Promise<void>;
  onStatusChange: (order: ServiceOrder, nextStatus: ServiceOrderStatus) => void;
  getOrderWhatsAppUrl: (order: ServiceOrder) => string;
}

export function ScheduleDetailDrawer({
  selectedOrder,
  updatingId,
  isRescheduling,
  onClose,
  onReschedule,
  onPaymentToggle,
  onStatusChange,
  getOrderWhatsAppUrl,
}: ScheduleDetailDrawerProps) {
  return (
    <ModalDialog
      isOpen={Boolean(selectedOrder)}
      onClose={onClose}
      variant="drawer"
      ariaLabel={
        selectedOrder ? `Instalación #${selectedOrder.orderNumber}` : undefined
      }
    >
      {selectedOrder && (
        <aside className="t-drawer">
          <div className="flex items-center justify-between px-6 py-4 border-b border-(--t-line)">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[17px] font-semibold text-(--t-text)">
                  #{selectedOrder.orderNumber}
                </h2>
                <span
                  className={`t-pill t-pill-dot ${getStatusPillClass(selectedOrder.status)}`}
                >
                  {getServiceOrderStatusLabel(selectedOrder.status)}
                </span>
              </div>
              <p className="text-[12.5px] text-(--t-muted) truncate mt-0.5">
                {selectedOrder.serviceName}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="t-ibtn shrink-0"
              aria-label="Cerrar"
            >
              <FiX className="size-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="rounded-2xl bg-(--t-card-2) p-4 space-y-2.5 text-[13px]">
              <p className="font-semibold text-(--t-text)">
                {selectedOrder.customerName}
              </p>
              <p className="flex items-center gap-2 text-(--t-muted)">
                <FiPhone className="size-4 shrink-0" />
                <span>{selectedOrder.customerPhone}</span>
              </p>
              {selectedOrder.customerEmail && (
                <p className="flex items-center gap-2 text-(--t-muted)">
                  <FiMail className="size-4 shrink-0" />
                  <span className="truncate">
                    {selectedOrder.customerEmail}
                  </span>
                </p>
              )}
              {selectedOrder.customerAddress && (
                <div className="flex items-start justify-between gap-2 pt-1">
                  <p className="flex items-start gap-2 text-(--t-text)">
                    <FiMapPin className="size-4 shrink-0 mt-0.5 text-(--t-muted)" />
                    <span>{selectedOrder.customerAddress}</span>
                  </p>
                  <a
                    href={buildGoogleMapsUrl(selectedOrder.customerAddress)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="t-link inline-flex items-center gap-1 shrink-0"
                  >
                    Maps
                    <FiExternalLink className="size-3" />
                  </a>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-(--t-card-2) p-3.5">
                <p className="text-[11.5px] font-semibold text-(--t-muted)">
                  Fecha preferida
                </p>
                <p className="text-[14px] font-semibold text-(--t-text) mt-1">
                  {selectedOrder.preferredDate || "Sin definir"}
                </p>
              </div>
              <div className="rounded-2xl bg-(--t-card-2) p-3.5">
                <p className="text-[11.5px] font-semibold text-(--t-muted)">
                  Franja horaria
                </p>
                <p className="text-[14px] font-semibold text-(--t-text) mt-1">
                  {selectedOrder.preferredTime || "A coordinar"}
                </p>
              </div>
            </div>

            <ScheduleRescheduleForm
              key={selectedOrder.id}
              isRescheduling={isRescheduling}
              onSubmit={(input) => onReschedule(selectedOrder, input)}
            />

            {selectedOrder.message && (
              <div className="rounded-2xl bg-(--t-card-2) p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-(--t-faint)">
                  Notas del cliente
                </p>
                <p className="text-[13px] text-(--t-text) leading-relaxed">
                  {selectedOrder.message}
                </p>
              </div>
            )}

            <div className="rounded-2xl bg-(--t-card-2) p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11.5px] font-semibold text-(--t-muted)">
                  Importe / Cobro
                </p>
                <p className="text-[16px] font-semibold text-(--t-text)">
                  {moneyToNumber(selectedOrder.total) > 0
                    ? formatCurrency(moneyToNumber(selectedOrder.total))
                    : "A cotizar"}
                </p>
              </div>
              <button
                type="button"
                disabled={updatingId === selectedOrder.id}
                onClick={() => void onPaymentToggle(selectedOrder)}
                className={`t-pill t-pill-dot cursor-pointer ${
                  selectedOrder.isPaid ? "t-pill-good" : "t-pill-warn"
                }`}
              >
                {selectedOrder.isPaid ? "Pagado" : "Pendiente"}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-(--t-faint)">
                Cambiar estado operativo
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DRAWER_STATUS_ACTIONS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={
                      updatingId === selectedOrder.id ||
                      selectedOrder.status === st
                    }
                    onClick={() => onStatusChange(selectedOrder, st)}
                    className={`t-btn-sm justify-start disabled:opacity-50 ${
                      selectedOrder.status === st ? "t-chip-active" : ""
                    }`}
                  >
                    <FiCheck className="size-3.5" />
                    {getServiceOrderStatusLabel(st)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="t-modal-footer-bar">
            {selectedOrder.customerAddress && (
              <a
                href={buildGoogleMapsUrl(selectedOrder.customerAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="t-btn"
              >
                <FiMapPin className="size-4" />
                Mapa
              </a>
            )}
            <a
              href={getOrderWhatsAppUrl(selectedOrder)}
              target="_blank"
              rel="noopener noreferrer"
              className="t-btn-primary"
            >
              <FiMessageCircle className="size-4" />
              Avisar técnico en camino
            </a>
          </div>
        </aside>
      )}
    </ModalDialog>
  );
}
