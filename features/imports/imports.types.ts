export type ImportTargetKind = "ENTITY" | "DATASET";

export type ImportTargetEntity =
  "CUSTOMER" | "PRODUCT" | "SERVICE" | "ORDER" | "QUOTE";

export type ImportMode = "INSERT_ONLY" | "UPSERT" | "UPDATE_ONLY";

export type ImportOnError = "skip" | "abort";

export type ColumnTargetKind = "core" | "customField" | "dataset" | "ignore";

export type ImportColumnType =
  | "text"
  | "number"
  | "currency"
  | "date"
  | "boolean"
  | "enum"
  | "email"
  | "phone";

export interface ColumnMappingEntry {
  sourceColumn: string;
  targetField: string;
  targetKind: ColumnTargetKind;
  type?: ImportColumnType;
  label?: string;
  required?: boolean;
  options?: Record<string, unknown>;
}

export interface NewDatasetPayload {
  name: string;
  slug?: string;
  description?: string;
}

export interface ImportPreviewRequest {
  targetKind: ImportTargetKind;
  targetEntity?: ImportTargetEntity;
  datasetId?: string;
  mode?: ImportMode;
  dedupKey?: string;
  fileName?: string;
  rows: Record<string, unknown>[];
}

export interface ImportRowIssue {
  row?: number;
  rowIndex?: number;
  field?: string;
  column?: string;
  message: string;
}

export interface ImportPreviewResponse {
  batchId?: string;
  totalRows?: number;
  validRows?: number;
  errorRows?: number;
  columnMapping?: ColumnMappingEntry[];
  suggestedMapping?: ColumnMappingEntry[];
  columns?: string[];
  warnings?: string[];
  errors?: ImportRowIssue[];
  sampleRows?: Record<string, unknown>[];
}

export interface ImportCommitRequest {
  batchId?: string;
  targetKind: ImportTargetKind;
  targetEntity?: ImportTargetEntity;
  datasetId?: string;
  newDataset?: NewDatasetPayload;
  columnMapping: ColumnMappingEntry[];
  mode: ImportMode;
  dedupKey?: string;
  onError: ImportOnError;
  autoCreateCustomFields?: boolean;
  fileName?: string;
  rows: Record<string, unknown>[];
}

export interface ImportCommitResponse {
  batchId?: string;
  id?: string;
  status?: string;
  totalRows?: number;
  insertedCount?: number;
  createdCount?: number;
  updatedCount?: number;
  skippedCount?: number;
  failedCount?: number;
  errorCount?: number;
  errors?: ImportRowIssue[];
  datasetId?: string;
}

export interface ImportBatchSummary {
  id: string;
  batchId?: string;
  fileName?: string | null;
  targetKind: ImportTargetKind;
  targetEntity?: ImportTargetEntity | null;
  datasetId?: string | null;
  datasetName?: string | null;
  mode?: ImportMode;
  status: string;
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  createdAt: string;
  completedAt?: string | null;
  rolledBackAt?: string | null;
  createdByName?: string | null;
}

export interface ImportBatchDetail extends ImportBatchSummary {
  dedupKey?: string | null;
  onError?: ImportOnError;
  columnMapping?: ColumnMappingEntry[];
  errors?: ImportRowIssue[];
  warnings?: string[];
}

export interface DatasetOption {
  id: string;
  name: string;
  slug?: string;
}

export const IMPORT_MAX_ROWS = 500;

export const IMPORT_ENTITIES: ReadonlyArray<{
  id: ImportTargetEntity;
  label: string;
  coreFields: ReadonlyArray<{ key: string; label: string }>;
  defaultDedupKeys: readonly string[];
}> = [
  {
    id: "CUSTOMER",
    label: "Clientes",
    coreFields: [
      { key: "name", label: "Nombre" },
      { key: "phone", label: "Teléfono" },
      { key: "email", label: "Email" },
      { key: "address", label: "Dirección" },
      { key: "notes", label: "Notas" },
    ],
    defaultDedupKeys: ["phone", "email"],
  },
  {
    id: "PRODUCT",
    label: "Productos",
    coreFields: [
      { key: "name", label: "Nombre" },
      { key: "sku", label: "SKU" },
      { key: "category", label: "Categoría" },
      { key: "description", label: "Descripción" },
      { key: "price", label: "Precio" },
      { key: "stock", label: "Stock" },
      { key: "isActive", label: "Activo" },
    ],
    defaultDedupKeys: ["sku", "name"],
  },
  {
    id: "SERVICE",
    label: "Servicios",
    coreFields: [
      { key: "name", label: "Nombre" },
      { key: "description", label: "Descripción" },
      { key: "category", label: "Categoría" },
      { key: "basePrice", label: "Precio base" },
      { key: "durationMinutes", label: "Duración (min)" },
      { key: "isActive", label: "Activo" },
    ],
    defaultDedupKeys: ["name"],
  },
  {
    id: "ORDER",
    label: "Órdenes",
    coreFields: [
      { key: "orderNumber", label: "Número de orden" },
      { key: "customerName", label: "Cliente" },
      { key: "customerPhone", label: "Teléfono" },
      { key: "customerEmail", label: "Email" },
      { key: "status", label: "Estado" },
      { key: "total", label: "Total" },
      { key: "notes", label: "Notas" },
    ],
    defaultDedupKeys: ["orderNumber"],
  },
  {
    id: "QUOTE",
    label: "Presupuestos",
    coreFields: [
      { key: "quoteNumber", label: "Número" },
      { key: "title", label: "Título" },
      { key: "customerName", label: "Cliente" },
      { key: "customerPhone", label: "Teléfono" },
      { key: "customerEmail", label: "Email" },
      { key: "customerAddress", label: "Dirección" },
      { key: "status", label: "Estado" },
      { key: "notes", label: "Notas" },
    ],
    defaultDedupKeys: ["quoteNumber"],
  },
];

export const IMPORT_MODES: ReadonlyArray<{
  id: ImportMode;
  label: string;
  description: string;
}> = [
  {
    id: "INSERT_ONLY",
    label: "Solo insertar",
    description: "Crea registros nuevos sin modificar existentes.",
  },
  {
    id: "UPSERT",
    label: "Insertar o actualizar",
    description: "Actualiza coincidencias por clave y crea los nuevos.",
  },
  {
    id: "UPDATE_ONLY",
    label: "Solo actualizar",
    description: "Actualiza únicamente registros que ya existan.",
  },
];

export const IMPORT_COLUMN_TYPES: ReadonlyArray<{
  id: ImportColumnType;
  label: string;
}> = [
  { id: "text", label: "Texto" },
  { id: "number", label: "Número" },
  { id: "currency", label: "Moneda" },
  { id: "date", label: "Fecha" },
  { id: "boolean", label: "Sí / No" },
  { id: "enum", label: "Opciones" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Teléfono" },
];
