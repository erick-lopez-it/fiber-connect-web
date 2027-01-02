import {
  createEmptyDraftColumn,
  type DraftDatasetColumn,
} from "./components/dataset-column-editor";
import {
  DATASET_SLUG_REGEX,
  type DatasetChartType,
  type DatasetColumn,
  type DatasetDateTrunc,
  type DatasetInput,
  type DatasetMetricOp,
} from "./datasets.types";

export interface DatasetFormErrors {
  name?: string;
  slug?: string;
  columns?: string;
  metricColumn?: string;
}

export interface DatasetFormState {
  name: string;
  slug: string;
  description: string;
  columns: DraftDatasetColumn[];
  externalKeyColumn: string;
  pinned: boolean;
  chartType: DatasetChartType;
  metricOp: DatasetMetricOp;
  metricColumn: string;
  groupBy: string;
  dateTrunc: DatasetDateTrunc | "";
}

export function columnsToDraft(columns: DatasetColumn[]): DraftDatasetColumn[] {
  if (columns.length === 0) return [createEmptyDraftColumn()];
  return columns.map((col, idx) => ({
    _id: `existing-${idx}-${col.key}`,
    key: col.key,
    keyTouched: true,
    label: col.label,
    type: col.type,
    required: Boolean(col.required),
    searchable: Boolean(col.searchable),
    optionsText: (col.options ?? []).join(", "),
  }));
}

export function validateAndBuildDatasetInput(state: DatasetFormState): {
  errors: DatasetFormErrors;
  payload: DatasetInput | null;
} {
  const errors: DatasetFormErrors = {};
  const trimmedName = state.name.trim();
  const trimmedSlug = state.slug.trim().toLowerCase();

  if (!trimmedName) errors.name = "Ingresá un nombre para el dataset";
  if (!trimmedSlug || !DATASET_SLUG_REGEX.test(trimmedSlug)) {
    errors.slug =
      "Slug inválido: minúsculas, números y guiones (2 a 80 caracteres)";
  }

  const parsedColumns: DatasetColumn[] = [];
  const seenKeys = new Set<string>();
  for (const col of state.columns) {
    const k = col.key.trim();
    const l = col.label.trim();
    if (!k || !l) {
      errors.columns = "Todas las columnas deben tener etiqueta y clave";
      break;
    }
    if (seenKeys.has(k)) {
      errors.columns = `La clave "${k}" está repetida`;
      break;
    }
    seenKeys.add(k);
    const opts =
      col.type === "enum"
        ? col.optionsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
    if (col.type === "enum" && (!opts || opts.length === 0)) {
      errors.columns = `La columna "${l}" requiere al menos una opción`;
      break;
    }
    parsedColumns.push({
      key: k,
      label: l,
      type: col.type,
      required: col.required,
      searchable: col.searchable,
      ...(opts ? { options: opts } : {}),
    });
  }

  if (parsedColumns.length === 0) {
    errors.columns = "Agregá al menos una columna";
  }
  if (state.pinned && state.metricOp !== "count" && !state.metricColumn) {
    errors.metricColumn = "Elegí una columna numérica para esta operación";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  const searchColumns = parsedColumns
    .filter((c) => c.searchable)
    .map((c) => c.key);

  const payload: DatasetInput = {
    slug: trimmedSlug,
    name: trimmedName,
    ...(state.description.trim()
      ? { description: state.description.trim() }
      : {}),
    columns: parsedColumns,
    ...(state.externalKeyColumn
      ? { externalKeyColumn: state.externalKeyColumn }
      : {}),
    ...(searchColumns.length > 0 ? { searchColumns } : {}),
    dashboardConfig: state.pinned
      ? {
          pinned: true,
          chartType: state.chartType,
          metricOp: state.metricOp,
          ...(state.metricColumn ? { metricColumn: state.metricColumn } : {}),
          ...(state.groupBy ? { groupBy: state.groupBy } : {}),
          ...(state.groupBy && state.dateTrunc
            ? { dateTrunc: state.dateTrunc }
            : {}),
        }
      : { pinned: false },
  };

  return { errors: {}, payload };
}
