import {
  FiCheck,
  FiEye,
  FiMessageCircle,
  FiPackage,
  FiSettings,
  FiX,
} from "react-icons/fi";
import { StatusPill } from "@/shared/ui/status-pill";
import { getInitials } from "@/shared/utils/formatters";
import type { UnifiedOrder } from "../orders.types";
import { ORDER_STATUS_TONE } from "../orders.utils";

interface OrderRowProps {
  order: UnifiedOrder;
  selected: boolean;
  onToggleSelect: (key: string) => void;
  onViewDetails: (order: UnifiedOrder) => void;
  onStatusChange: (order: UnifiedOrder, status: string) => void;
  onPaymentToggle: (order: UnifiedOrder, isPaid: boolean) => void;
  onWhatsappSent: (orderId: string) => void;
  getStatusLabel: (order: UnifiedOrder) => string;
}

export default function OrderRow({
  order,
  selected,
  onToggleSelect,
  onViewDetails,
  onStatusChange,
  onPaymentToggle,
  onWhatsappSent,
  getStatusLabel,
}: OrderRowProps) {
  const rowKey = `${order.type}-${order.id}`;
  return (
    <tr>
      <td className="w-10">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(rowKey)}
          aria-label={`Seleccionar orden #${order.orderNumber}`}
          className="size-4 rounded accent-(--t-primary) cursor-pointer"
        />
      </td>
      <td>
        <button
          type="button"
          onClick={() => onViewDetails(order)}
          className="font-semibold text-(--t-text) text-left cursor-pointer hover:text-(--t-primary-ink) hover:underline"
        >
          #{order.orderNumber}
        </button>
      </td>
      <td>
        <div className="flex items-center gap-2.5">
          <span className="rounded-full bg-(--t-card-3) text-(--t-text) text-[11px] font-bold flex items-center justify-center shrink-0 size-7">
            {getInitials(order.customerName)}
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-(--t-text) truncate">
              {order.customerName}
            </p>
            <p className="text-[11.5px] text-(--t-muted) truncate">
              {order.customerPhone || "Sin celular"}
            </p>
          </div>
        </div>
      </td>
      <td>
        <StatusPill tone="neutral">
          {order.type === "PRODUCT" ? (
            <FiPackage className="size-3" />
          ) : (
            <FiSettings className="size-3" />
          )}
          {order.type === "PRODUCT" ? "Producto" : "Servicio"}
        </StatusPill>
      </td>
      <td className="font-semibold text-(--t-text)">
        {order.total > 0
          ? `$${order.total.toLocaleString("es-AR")}`
          : "A cotizar"}
      </td>
      <td>
        <StatusPill tone={ORDER_STATUS_TONE[order.status]} dot>
          {getStatusLabel(order)}
        </StatusPill>
      </td>
      <td>
        <button
          type="button"
          onClick={() => onPaymentToggle(order, !order.isPaid)}
          className={`t-pill t-pill-dot cursor-pointer transition-opacity hover:opacity-80 ${
            order.isPaid ? "t-pill-good" : "t-pill-neutral"
          }`}
        >
          {order.isPaid ? "Pagado" : "Pendiente"}
        </button>
      </td>
      <td className="text-right">
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onViewDetails(order)}
            className="rounded-[9px] flex items-center justify-center text-(--t-muted) transition-colors size-8 hover:text-(--t-text) hover:bg-(--t-well)"
            title="Ver detalles"
            aria-label="Ver detalles"
          >
            <FiEye className="size-4" />
          </button>
          {order.status === "PENDING" && (
            <>
              <button
                type="button"
                onClick={() => onStatusChange(order, "COMPLETED")}
                className="rounded-[9px] flex items-center justify-center text-(--t-good) transition-colors size-8 hover:bg-(--t-good-soft)"
                title="Marcar como completada"
                aria-label="Marcar como completada"
              >
                <FiCheck className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onStatusChange(order, "CANCELLED")}
                className="rounded-[9px] flex items-center justify-center text-(--t-bad) transition-colors size-8 hover:bg-(--t-bad-soft)"
                title="Cancelar"
                aria-label="Cancelar"
              >
                <FiX className="size-4" />
              </button>
            </>
          )}
          {order.type === "PRODUCT" &&
            order.originalOrder &&
            !order.originalOrder.whatsappSent && (
              <button
                type="button"
                onClick={() => onWhatsappSent(order.id)}
                className="rounded-[9px] flex items-center justify-center text-(--t-good) transition-colors size-8 hover:bg-(--t-good-soft)"
                title="Marcar WhatsApp enviado"
                aria-label="Marcar WhatsApp enviado"
              >
                <FiMessageCircle className="size-4" />
              </button>
            )}
        </div>
      </td>
    </tr>
  );
}
