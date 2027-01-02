export type DatasetColumnType =
  | "text"
  | "number"
  | "currency"
  | "date"
  | "boolean"
  | "enum"
  | "email"
  | "phone";

export type DatasetChartType = "kpi" | "bar" | "line" | "table";

export type DatasetMetricOp = "count" | "sum" | "avg" | "min" | "max";

export type DatasetDateTrunc = "hour" | "day" | "week" | "month";

export type DatasetFilterOp =
  "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains";

export interface DatasetColumn {
  key: string;
  label: string;
  type: DatasetColumnType;
  required?: boolean;
  searchable?: boolean;
  options?: string[];
}

export interface DatasetDashboardConfig {
  pinned?: boolean;
  chartType?: DatasetChartType;
  metricOp?: DatasetMetricOp;
  metricColumn?: string;
  groupBy?: string;
  dateTrunc?: DatasetDateTrunc;
}

export interface Dataset {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  columns: DatasetColumn[];
  externalKeyColumn?: string | null;
  searchColumns?: string[];
  dashboardConfig?: DatasetDashboardConfig | null;
  recordsCount?: number;
  _count?: {
    records?: number;
  };
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface DatasetInput {
  slug: string;
  name: string;
  description?: string;
  columns: DatasetColumn[];
  externalKeyColumn?: string;
  searchColumns?: string[];
  dashboardConfig?: DatasetDashboardConfig;
}

export type DatasetUpdateInput = Partial<DatasetInput>;

export interface DatasetRecord {
  id: string;
  datasetId?: string;
  externalKey?: string | null;
  data: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface DatasetRecordPayload {
  data: Record<string, unknown>;
  externalKey?: string;
}

export interface DatasetAggregateFilter {
  column: string;
  op: DatasetFilterOp;
  value: string | number | boolean;
}

export interface DatasetAggregateRequest {
  op: DatasetMetricOp;
  column?: string;
  groupBy?: string;
  dateTrunc?: DatasetDateTrunc;
  filters?: DatasetAggregateFilter[];
}

export interface DatasetAggregateRow {
  label: string;
  value: number;
  count: number;
}

export interface NormalizedAggregateResult {
  headline: number | null;
  rows: DatasetAggregateRow[];
}

export const DATASET_SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

export const DATASET_COLUMN_TYPE_LABELS: Record<DatasetColumnType, string> = {
  text: "Texto",
  number: "Número",
  currency: "Moneda ($)",
  date: "Fecha",
  boolean: "Sí / No",
  enum: "Lista (Enum)",
  email: "Email",
  phone: "Teléfono",
};

export const DATASET_METRIC_OP_LABELS: Record<DatasetMetricOp, string> = {
  count: "Conteo",
  sum: "Suma",
  avg: "Promedio",
  min: "Mínimo",
  max: "Máximo",
};

export const DATASET_CHART_TYPE_LABELS: Record<DatasetChartType, string> = {
  kpi: "Tarjeta KPI",
  bar: "Barras",
  line: "Línea temporal",
  table: "Tabla",
};

export const DATASET_DATE_TRUNC_LABELS: Record<DatasetDateTrunc, string> = {
  hour: "Por hora",
  day: "Por día",
  week: "Por semana",
  month: "Por mes",
};

export const DATASET_FILTER_OP_LABELS: Record<DatasetFilterOp, string> = {
  eq: "Igual a",
  neq: "Distinto de",
  gt: "Mayor que",
  gte: "Mayor o igual",
  lt: "Menor que",
  lte: "Menor o igual",
  contains: "Contiene",
};
