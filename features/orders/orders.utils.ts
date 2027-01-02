import type { StatusTone } from "@/shared/ui/status-pill";
import { moneyToNumber } from "@/shared/utils/money";
import type { ExportFormat } from "@/shared/utils/server-export";
import type { ExportColumn } from "@/shared/utils/xlsx-export";
import type {
  OrderStatus,
  PaymentMethod,
  ProductOrder,
  ServiceOrder,
  ServiceOrderStatus,
  UnifiedOrder,
} from "./orders.types";

export const PRODUCT_ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmado",
  PROCESSING: "En proceso",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
} as const;

export const SERVICE_ORDER_STATUS_LABELS: Record<ServiceOrderStatus, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  PROCESSING: "En proceso",
  COMPLETED: "Completada",
  CANCELLED: "Cancelada",
} as const;

export const ORDER_STATUS_TONE: Record<OrderStatus, StatusTone> = {
  PENDING: "warn",
  CONFIRMED: "primary",
  PROCESSING: "primary",
  COMPLETED: "good",
  CANCELLED: "bad",
} as const;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  TRANSFERENCIA: "Transferencia",
  TARJETA_CREDITO: "Tarjeta de Crédito",
  TARJETA_DEBITO: "Tarjeta de Débito",
  EFECTIVO: "Efectivo",
} as const;

export const getProductOrderStatusLabel = (status: OrderStatus): string => {
  return PRODUCT_ORDER_STATUS_LABELS[status] || status;
};

export const getServiceOrderStatusLabel = (
  status: ServiceOrderStatus,
): string => {
  return SERVICE_ORDER_STATUS_LABELS[status] || status;
};

export const getPaymentMethodLabel = (method: PaymentMethod): string => {
  return PAYMENT_METHOD_LABELS[method] || method;
};

export const productOrderToUnified = (order: ProductOrder): UnifiedOrder => ({
  id: order.id,
  orderNumber: order.orderNumber,
  type: "PRODUCT",
  customerName: order.customerName,
  customerPhone: order.customerPhone || null,
  total: moneyToNumber(order.total),
  status: order.status,
  isPaid: order.isPaid,
  createdAt: order.createdAt,
  originalOrder: order,
});

export const serviceOrderToUnified = (order: ServiceOrder): UnifiedOrder => ({
  id: order.id,
  orderNumber: order.orderNumber,
  type: "SERVICE",
  customerName: order.customerName,
  customerPhone: order.customerPhone || null,
  total: moneyToNumber(order.total),
  status: order.status,
  isPaid: order.isPaid,
  createdAt: order.createdAt,
  originalServiceOrder: order,
});

export function getUnifiedOrderStatusLabel(order: UnifiedOrder): string {
  return order.type === "PRODUCT"
    ? getProductOrderStatusLabel(order.status as OrderStatus)
    : getServiceOrderStatusLabel(order.status as ServiceOrderStatus);
}

export function getOrderDayGroupLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000);
  if (diffDays === 0) return "HOY";
  if (diffDays === 1) return "AYER";
  return d.toLocaleDateString("es-AR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export interface OrderDayGroup {
  label: string;
  items: UnifiedOrder[];
}

export function groupOrdersByDay(orders: UnifiedOrder[]): OrderDayGroup[] {
  const groups: OrderDayGroup[] = [];
  for (const order of orders) {
    const label = getOrderDayGroupLabel(order.createdAt);
    const last = groups[groups.length - 1];
    if (!last || last.label !== label) groups.push({ label, items: [order] });
    else last.items.push(order);
  }
  return groups;
}

export function countOrdersByStatus(
  orders: UnifiedOrder[],
): Record<string, number> {
  const counts: Record<string, number> = {
    ALL: orders.length,
    PENDING: 0,
    CONFIRMED: 0,
    PROCESSING: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };
  for (const o of orders) {
    counts[o.status] = (counts[o.status] ?? 0) + 1;
  }
  return counts;
}

export function computeOrdersSummary(orders: UnifiedOrder[]) {
  let pendingCount = 0;
  let paidTotal = 0;
  let unpaidTotal = 0;
  for (const o of orders) {
    if (o.status === "PENDING") pendingCount += 1;
    if (o.status === "CANCELLED") continue;
    if (o.isPaid) paidTotal += o.total;
    else if (o.total > 0) unpaidTotal += o.total;
  }
  return { pendingCount, paidTotal, unpaidTotal };
}

const ORDER_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "orderNumber", label: "Número", type: "text", width: 16 },
  { key: "customerName", label: "Cliente", type: "text", width: 26 },
  { key: "customerPhone", label: "Celular", type: "text", width: 18 },
  { key: "type", label: "Tipo", type: "text", width: 14 },
  { key: "total", label: "Total", type: "currency", sumTotal: true },
  { key: "status", label: "Estado", type: "text", width: 16 },
  { key: "isPaid", label: "Pagado", type: "boolean" },
  { key: "createdAt", label: "Fecha", type: "datetime" },
];

export async function exportOrders(
  source: UnifiedOrder[],
  filename: string,
  format: ExportFormat = "xlsx",
): Promise<void> {
  const baseFilename = filename.replace(/\.(xlsx|csv)$/i, "");
  const rows = source.map((o) => ({
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerPhone: o.customerPhone ?? "",
    type: o.type === "PRODUCT" ? "Producto" : "Servicio",
    total: o.total,
    status: getUnifiedOrderStatusLabel(o),
    isPaid: o.isPaid,
    createdAt: o.createdAt,
  }));

  if (format === "xlsx") {
    const { downloadXlsx } = await import("@/shared/utils/xlsx-export");
    const paidCount = source.filter((o) => o.isPaid).length;
    const pendingCount = source.filter((o) => o.status === "PENDING").length;
    downloadXlsx({
      filename: `${baseFilename}.xlsx`,
      title: "Órdenes",
      subtitle: `${rows.length} órdenes exportadas`,
      sheetName: "Órdenes",
      columns: ORDER_EXPORT_COLUMNS,
      rows,
      includeSummarySheet: true,
      metadata: [
        { label: "Pagadas", value: paidCount },
        { label: "Pendientes", value: pendingCount },
      ],
    });
  } else {
    const { downloadStructuredCsv } = await import("@/shared/utils/csv-export");
    downloadStructuredCsv({
      filename: `${baseFilename}.csv`,
      columns: ORDER_EXPORT_COLUMNS,
      rows,
    });
  }
}

export async function exportOrdersCsv(
  source: UnifiedOrder[],
  filename: string,
): Promise<void> {
  const { downloadCsv } = await import("@/shared/utils/csv-export");
  downloadCsv(
    filename,
    [
      "Número",
      "Cliente",
      "Celular",
      "Tipo",
      "Total",
      "Estado",
      "Pago",
      "Fecha",
    ],
    source.map((o) => [
      o.orderNumber,
      o.customerName,
      o.customerPhone ?? "",
      o.type === "PRODUCT" ? "Producto" : "Servicio",
      o.total,
      getUnifiedOrderStatusLabel(o),
      o.isPaid ? "Pagado" : "Pendiente",
      new Date(o.createdAt).toLocaleDateString("es-AR"),
    ]),
  );
}
