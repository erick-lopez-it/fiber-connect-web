import type {
  ProductOrder,
  ServiceOrder,
  UnifiedOrder,
} from "@/features/orders/orders.types";
import {
  productOrderToUnified,
  serviceOrderToUnified,
} from "@/features/orders/orders.utils";
import { downloadCsv, downloadStructuredCsv } from "@/shared/utils/csv-export";
import { formatCurrency } from "@/shared/utils/formatters";
import type { ExportFormat } from "@/shared/utils/server-export";
import {
  buildWhatsAppUrl,
  renderWhatsAppTemplate,
} from "@/shared/utils/whatsapp-templates";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";

export interface CustomerSummary {
  id?: string;
  key: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes?: string | null;
  customFields?: Record<string, unknown> | null;
  ordersCount: number;
  productOrdersCount: number;
  serviceOrdersCount: number;
  totalSpent: number;
  paidAmount: number;
  pendingAmount: number;
  lastOrderAt: string;
  orders: UnifiedOrder[];
}

export function aggregateCustomersFromOrders(
  productOrders?: ProductOrder[],
  serviceOrders?: ServiceOrder[],
): CustomerSummary[] {
  const unified: UnifiedOrder[] = [
    ...(productOrders?.map(productOrderToUnified) ?? []),
    ...(serviceOrders?.map(serviceOrderToUnified) ?? []),
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const map = new Map<string, CustomerSummary>();

  for (const order of unified) {
    const sourceOrder = order.originalOrder ?? order.originalServiceOrder;
    const orderEmail = sourceOrder?.customerEmail ?? null;
    const orderAddress = sourceOrder?.customerAddress ?? null;
    const emailKey = orderEmail?.trim().toLowerCase();
    const phoneDigits = order.customerPhone?.replace(/\D/g, "");
    const nameKey = order.customerName.trim().toLowerCase();
    const key =
      (emailKey && emailKey.length > 3 ? `e:${emailKey}` : "") ||
      (phoneDigits && phoneDigits.length >= 6 ? `p:${phoneDigits}` : "") ||
      `n:${nameKey}`;

    const existing = map.get(key);
    const isCancelled = order.status === "CANCELLED";
    const orderTotal = isCancelled ? 0 : order.total;
    const paidInc = !isCancelled && order.isPaid ? order.total : 0;
    const pendingInc =
      !isCancelled && !order.isPaid && order.total > 0 ? order.total : 0;

    if (!existing) {
      map.set(key, {
        key,
        name: order.customerName,
        email: orderEmail,
        phone: order.customerPhone ?? null,
        address: orderAddress,
        ordersCount: 1,
        productOrdersCount: order.type === "PRODUCT" ? 1 : 0,
        serviceOrdersCount: order.type === "SERVICE" ? 1 : 0,
        totalSpent: orderTotal,
        paidAmount: paidInc,
        pendingAmount: pendingInc,
        lastOrderAt: order.createdAt,
        orders: [order],
      });
    } else {
      existing.ordersCount += 1;
      if (order.type === "PRODUCT") existing.productOrdersCount += 1;
      else existing.serviceOrdersCount += 1;
      existing.totalSpent += orderTotal;
      existing.paidAmount += paidInc;
      existing.pendingAmount += pendingInc;
      if (!existing.email && orderEmail) {
        existing.email = orderEmail;
      }
      if (!existing.phone && order.customerPhone) {
        existing.phone = order.customerPhone;
      }
      if (!existing.address && orderAddress) {
        existing.address = orderAddress;
      }
      if (
        new Date(order.createdAt).getTime() >
        new Date(existing.lastOrderAt).getTime()
      ) {
        existing.lastOrderAt = order.createdAt;
      }
      existing.orders.push(order);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime(),
  );
}

export function formatLastOrderDate(value?: string | null): string {
  if (!value) return "Sin actividad";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin actividad";
  return date.toLocaleDateString("es-AR");
}

export function buildCustomerWhatsAppHref(
  customer: CustomerSummary,
  brandName: string,
  templates: { paymentReminder: string; orderConfirm: string },
): string | null {
  if (!customer.phone) return null;
  if (customer.phone.replace(/\D/g, "").length < 7) return null;
  const tpl =
    customer.pendingAmount > 0
      ? templates.paymentReminder
      : templates.orderConfirm;
  const latestOrder = customer.orders[0];
  const msg = renderWhatsAppTemplate(tpl, {
    cliente: customer.name,
    empresa: brandName,
    orden: latestOrder ? `#${latestOrder.orderNumber}` : "",
    total: formatCurrency(customer.pendingAmount),
  });
  return buildWhatsAppUrl(customer.phone, msg);
}

export type CustomerFilter =
  "ALL" | "RECURRING" | "PENDING_BALANCE" | "WITH_SERVICES";

export const CUSTOMER_FILTER_CHIPS = [
  { id: "ALL", label: "Todos" },
  { id: "RECURRING", label: "Recurrentes" },
  { id: "PENDING_BALANCE", label: "Saldo pendiente" },
  { id: "WITH_SERVICES", label: "Con servicios" },
] as const;

export function computeCustomerMetrics(customers: CustomerSummary[]) {
  let recurring = 0;
  let totalBilled = 0;
  let totalPending = 0;
  for (const c of customers) {
    if (c.ordersCount > 1) recurring += 1;
    totalBilled += c.totalSpent;
    totalPending += c.pendingAmount;
  }
  return { total: customers.length, recurring, totalBilled, totalPending };
}

export function filterCustomerSummaries(
  customers: CustomerSummary[],
  searchTerm: string,
  filter: CustomerFilter,
): CustomerSummary[] {
  const q = searchTerm.trim().toLowerCase();
  return customers.filter((c) => {
    if (
      q &&
      !c.name.toLowerCase().includes(q) &&
      !c.email?.toLowerCase().includes(q) &&
      !c.phone?.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (filter === "RECURRING") return c.ordersCount > 1;
    if (filter === "PENDING_BALANCE") return c.pendingAmount > 0;
    if (filter === "WITH_SERVICES") return c.serviceOrdersCount > 0;
    return true;
  });
}

const CUSTOMER_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "name", label: "Cliente", type: "text", width: 26 },
  { key: "email", label: "Email", type: "text", width: 28 },
  { key: "phone", label: "Celular", type: "text", width: 18 },
  { key: "address", label: "Dirección", type: "text", width: 30 },
  { key: "ordersCount", label: "Órdenes", type: "integer", sumTotal: true },
  {
    key: "productOrdersCount",
    label: "Productos",
    type: "integer",
    sumTotal: true,
  },
  {
    key: "serviceOrdersCount",
    label: "Servicios",
    type: "integer",
    sumTotal: true,
  },
  {
    key: "totalSpent",
    label: "Total facturado",
    type: "currency",
    sumTotal: true,
  },
  {
    key: "pendingAmount",
    label: "Saldo pendiente",
    type: "currency",
    sumTotal: true,
  },
  { key: "lastOrderAt", label: "Última actividad", type: "date" },
];

export function exportCustomers(
  customers: CustomerSummary[],
  format: ExportFormat = "xlsx",
) {
  const rows = customers.map((c) => ({
    name: c.name,
    email: c.email ?? "",
    phone: c.phone ?? "",
    address: c.address ?? "",
    ordersCount: c.ordersCount,
    productOrdersCount: c.productOrdersCount,
    serviceOrdersCount: c.serviceOrdersCount,
    totalSpent: c.totalSpent,
    pendingAmount: c.pendingAmount,
    lastOrderAt: c.lastOrderAt,
  }));

  if (format === "xlsx") {
    const metrics = computeCustomerMetrics(customers);
    downloadXlsx({
      filename: "clientes-fiber-connect.xlsx",
      title: "Directorio de clientes",
      subtitle: `${rows.length} clientes exportados`,
      sheetName: "Clientes",
      columns: CUSTOMER_EXPORT_COLUMNS,
      rows,
      includeSummarySheet: true,
      metadata: [
        { label: "Clientes recurrentes", value: metrics.recurring },
        { label: "Total facturado", value: metrics.totalBilled },
        { label: "Saldo pendiente", value: metrics.totalPending },
      ],
    });
  } else {
    downloadStructuredCsv({
      filename: "clientes-fiber-connect.csv",
      columns: CUSTOMER_EXPORT_COLUMNS,
      rows,
    });
  }
}

export function exportCustomersCsv(customers: CustomerSummary[]) {
  downloadCsv(
    "clientes-fiber-connect.csv",
    [
      "Cliente",
      "Email",
      "Celular",
      "Dirección",
      "Órdenes",
      "Productos",
      "Servicios",
      "Total facturado",
      "Saldo pendiente",
      "Última actividad",
    ],
    customers.map((c) => [
      c.name,
      c.email ?? "",
      c.phone ?? "",
      c.address ?? "",
      c.ordersCount,
      c.productOrdersCount,
      c.serviceOrdersCount,
      c.totalSpent,
      c.pendingAmount,
      formatLastOrderDate(c.lastOrderAt),
    ]),
  );
}
