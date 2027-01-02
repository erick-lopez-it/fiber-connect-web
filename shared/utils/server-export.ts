import { API_CONFIG } from "@/shared/config/api.config";
import { apiDownload } from "./api-client";
import { downloadStructuredCsv, parseCsvRows } from "./csv-export";
import {
  downloadXlsx,
  type ExportColumn,
  type ExportColumnType,
} from "./xlsx-export";

export type ExportFormat = "xlsx" | "csv";

export type ServerExportKind =
  "orders" | "customers" | "products" | "services" | "quotes" | "audit";

interface ServerExportPreset {
  endpoint: string;
  filename: string;
  title: string;
  sheetName: string;
  knownColumns: Record<
    string,
    { label: string; type?: ExportColumnType; sumTotal?: boolean }
  >;
}

const SERVER_EXPORT_PRESETS: Record<ServerExportKind, ServerExportPreset> = {
  orders: {
    endpoint: API_CONFIG.ENDPOINTS.REPORTS_ORDERS_CSV,
    filename: "reporte-pedidos",
    title: "Reporte de Pedidos",
    sheetName: "Pedidos",
    knownColumns: {
      id: { label: "ID", type: "text" },
      order_number: { label: "Número de pedido", type: "text" },
      orderNumber: { label: "Número de pedido", type: "text" },
      customer_name: { label: "Cliente", type: "text" },
      customerName: { label: "Cliente", type: "text" },
      customer_email: { label: "Correo", type: "text" },
      customerEmail: { label: "Correo", type: "text" },
      status: { label: "Estado", type: "text" },
      payment_status: { label: "Estado de pago", type: "text" },
      paymentStatus: { label: "Estado de pago", type: "text" },
      subtotal: { label: "Subtotal", type: "currency", sumTotal: true },
      tax: { label: "Impuesto", type: "currency", sumTotal: true },
      total: { label: "Total", type: "currency", sumTotal: true },
      items_count: { label: "Artículos", type: "integer", sumTotal: true },
      itemsCount: { label: "Artículos", type: "integer", sumTotal: true },
      created_at: { label: "Fecha de creación", type: "datetime" },
      createdAt: { label: "Fecha de creación", type: "datetime" },
      updated_at: { label: "Última actualización", type: "datetime" },
      updatedAt: { label: "Última actualización", type: "datetime" },
    },
  },
  customers: {
    endpoint: API_CONFIG.ENDPOINTS.REPORTS_CUSTOMERS_CSV,
    filename: "reporte-clientes",
    title: "Reporte de Clientes",
    sheetName: "Clientes",
    knownColumns: {
      id: { label: "ID", type: "text" },
      name: { label: "Nombre", type: "text" },
      full_name: { label: "Nombre completo", type: "text" },
      fullName: { label: "Nombre completo", type: "text" },
      email: { label: "Correo", type: "text" },
      phone: { label: "Teléfono", type: "text" },
      company: { label: "Empresa", type: "text" },
      tax_id: { label: "RUC / NIT", type: "text" },
      taxId: { label: "RUC / NIT", type: "text" },
      orders_count: { label: "Pedidos", type: "integer", sumTotal: true },
      ordersCount: { label: "Pedidos", type: "integer", sumTotal: true },
      total_spent: { label: "Total gastado", type: "currency", sumTotal: true },
      totalSpent: { label: "Total gastado", type: "currency", sumTotal: true },
      active: { label: "Activo", type: "boolean" },
      is_active: { label: "Activo", type: "boolean" },
      isActive: { label: "Activo", type: "boolean" },
      created_at: { label: "Fecha de registro", type: "datetime" },
      createdAt: { label: "Fecha de registro", type: "datetime" },
    },
  },
  products: {
    endpoint: API_CONFIG.ENDPOINTS.REPORTS_PRODUCTS_CSV,
    filename: "reporte-productos",
    title: "Catálogo de Productos",
    sheetName: "Productos",
    knownColumns: {
      id: { label: "ID", type: "text" },
      sku: { label: "SKU", type: "text" },
      name: { label: "Nombre", type: "text" },
      category: { label: "Categoría", type: "text" },
      brand: { label: "Marca", type: "text" },
      price: { label: "Precio", type: "currency" },
      cost: { label: "Costo", type: "currency" },
      stock: { label: "Stock", type: "integer", sumTotal: true },
      active: { label: "Activo", type: "boolean" },
      is_active: { label: "Activo", type: "boolean" },
      isActive: { label: "Activo", type: "boolean" },
      featured: { label: "Destacado", type: "boolean" },
      created_at: { label: "Fecha de creación", type: "datetime" },
      createdAt: { label: "Fecha de creación", type: "datetime" },
    },
  },
  services: {
    endpoint: API_CONFIG.ENDPOINTS.REPORTS_SERVICES_CSV,
    filename: "reporte-servicios",
    title: "Catálogo de Servicios",
    sheetName: "Servicios",
    knownColumns: {
      id: { label: "ID", type: "text" },
      code: { label: "Código", type: "text" },
      name: { label: "Nombre", type: "text" },
      category: { label: "Categoría", type: "text" },
      price: { label: "Precio", type: "currency" },
      duration: { label: "Duración", type: "text" },
      active: { label: "Activo", type: "boolean" },
      is_active: { label: "Activo", type: "boolean" },
      isActive: { label: "Activo", type: "boolean" },
      featured: { label: "Destacado", type: "boolean" },
      created_at: { label: "Fecha de creación", type: "datetime" },
      createdAt: { label: "Fecha de creación", type: "datetime" },
    },
  },
  quotes: {
    endpoint: API_CONFIG.ENDPOINTS.REPORTS_QUOTES_CSV,
    filename: "reporte-cotizaciones",
    title: "Reporte de Cotizaciones",
    sheetName: "Cotizaciones",
    knownColumns: {
      id: { label: "ID", type: "text" },
      quote_number: { label: "Número de cotización", type: "text" },
      quoteNumber: { label: "Número de cotización", type: "text" },
      customer_name: { label: "Cliente", type: "text" },
      customerName: { label: "Cliente", type: "text" },
      customer_email: { label: "Correo", type: "text" },
      customerEmail: { label: "Correo", type: "text" },
      status: { label: "Estado", type: "text" },
      total: { label: "Total", type: "currency", sumTotal: true },
      valid_until: { label: "Válida hasta", type: "date" },
      validUntil: { label: "Válida hasta", type: "date" },
      created_at: { label: "Fecha de creación", type: "datetime" },
      createdAt: { label: "Fecha de creación", type: "datetime" },
    },
  },
  audit: {
    endpoint: API_CONFIG.ENDPOINTS.REPORTS_AUDIT_CSV,
    filename: "reporte-auditoria",
    title: "Registro de Auditoría",
    sheetName: "Auditoría",
    knownColumns: {
      id: { label: "ID", type: "text" },
      action: { label: "Acción", type: "text" },
      entity: { label: "Entidad", type: "text" },
      entity_id: { label: "ID de entidad", type: "text" },
      entityId: { label: "ID de entidad", type: "text" },
      actor: { label: "Usuario", type: "text" },
      actor_email: { label: "Correo del usuario", type: "text" },
      actorEmail: { label: "Correo del usuario", type: "text" },
      ip_address: { label: "IP", type: "text" },
      ipAddress: { label: "IP", type: "text" },
      created_at: { label: "Fecha y hora", type: "datetime" },
      createdAt: { label: "Fecha y hora", type: "datetime" },
    },
  },
};

function formatUnknownHeader(raw: string): string {
  const cleaned = raw
    .replace(/^cf_/i, "")
    .replace(/^custom_/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  if (!cleaned) return raw;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function buildColumnsForHeaders(
  headers: readonly string[],
  preset: ServerExportPreset,
): ExportColumn[] {
  return headers.map((header) => {
    const known = preset.knownColumns[header];
    if (known) {
      return {
        key: header,
        label: known.label,
        type: known.type ?? "text",
        sumTotal: known.sumTotal,
      };
    }
    return {
      key: header,
      label: formatUnknownHeader(header),
      type: "text",
    };
  });
}

function buildDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function downloadServerExport(
  kind: ServerExportKind,
  format: ExportFormat,
  options?: { includeCustomFields?: boolean },
): Promise<void> {
  const preset = SERVER_EXPORT_PRESETS[kind];
  const query = options?.includeCustomFields ? "?includeCustomFields=true" : "";
  const blob = await apiDownload(`${preset.endpoint}${query}`);
  const csvText = await blob.text();
  const { headers, rows } = parseCsvRows(csvText);

  const columns = buildColumnsForHeaders(headers, preset);
  const filename = `${preset.filename}-${buildDateStamp()}`;

  if (format === "xlsx") {
    downloadXlsx({
      filename: `${filename}.xlsx`,
      title: preset.title,
      sheetName: preset.sheetName,
      columns,
      rows,
      includeSummarySheet: true,
      metadata: [{ label: "Origen", value: "Servidor Fiber Connect" }],
    });
    return;
  }

  downloadStructuredCsv({
    filename: `${filename}.csv`,
    columns,
    rows,
  });
}
