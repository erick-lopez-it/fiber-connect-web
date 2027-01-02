import { isValidEmail } from "@/shared/utils/form-validation";
import { formatCurrency } from "@/shared/utils/formatters";

export type CustomFieldEntity =
  "CUSTOMER" | "PRODUCT" | "SERVICE" | "ORDER" | "QUOTE";

export type CustomFieldType =
  | "text"
  | "number"
  | "currency"
  | "date"
  | "boolean"
  | "enum"
  | "email"
  | "phone";

export interface CustomFieldOptions {
  values?: string[];
  min?: number;
  max?: number;
  maxLength?: number;
  defaultValue?: string | number | boolean;
}

export interface CustomFieldDefinition {
  id: string;
  entity: CustomFieldEntity;
  key: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  isPublic: boolean;
  options?: CustomFieldOptions | null;
  sortOrder: number;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomFieldCreatePayload {
  key: string;
  label: string;
  type: CustomFieldType;
  required?: boolean;
  isPublic?: boolean;
  options?: CustomFieldOptions;
  sortOrder?: number;
  description?: string;
}

export type CustomFieldUpdatePayload = Partial<CustomFieldCreatePayload>;

export type CustomFieldValues = Record<string, unknown>;

export const CUSTOM_FIELD_KEY_REGEX = /^[a-z][a-z0-9_]{0,63}$/;

export const CUSTOM_FIELD_ENTITIES: ReadonlyArray<{
  id: CustomFieldEntity;
  label: string;
  singular: string;
}> = [
  { id: "CUSTOMER", label: "Clientes", singular: "Cliente" },
  { id: "PRODUCT", label: "Productos", singular: "Producto" },
  { id: "SERVICE", label: "Servicios", singular: "Servicio" },
  { id: "ORDER", label: "Órdenes", singular: "Orden" },
  { id: "QUOTE", label: "Presupuestos", singular: "Presupuesto" },
];

export const CUSTOM_FIELD_TYPES: ReadonlyArray<{
  id: CustomFieldType;
  label: string;
}> = [
  { id: "text", label: "Texto" },
  { id: "number", label: "Número" },
  { id: "currency", label: "Moneda" },
  { id: "date", label: "Fecha" },
  { id: "boolean", label: "Sí / No" },
  { id: "enum", label: "Lista de opciones" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Teléfono" },
];

export const CUSTOM_FIELD_TYPE_LABELS: Record<CustomFieldType, string> = {
  text: "Texto",
  number: "Número",
  currency: "Moneda",
  date: "Fecha",
  boolean: "Sí / No",
  enum: "Opciones",
  email: "Email",
  phone: "Teléfono",
};

export function slugifyFieldKey(label: string): string {
  const normalized = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!normalized) return "";
  const prefixed = /^[a-z]/.test(normalized) ? normalized : `f_${normalized}`;
  return prefixed.slice(0, 64);
}

export function extractCustomFields(record: unknown): CustomFieldValues {
  if (!record || typeof record !== "object") return {};
  const raw = (record as { customFields?: unknown }).customFields;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return { ...(raw as CustomFieldValues) };
}

export function isCustomFieldEmpty(
  type: CustomFieldType,
  value: unknown,
): boolean {
  if (value === undefined || value === null) return true;
  if (type === "boolean") return false;
  if (typeof value === "string") return value.trim() === "";
  return false;
}

export function sanitizeCustomFieldValues(
  definitions: readonly CustomFieldDefinition[],
  values: CustomFieldValues,
): CustomFieldValues {
  const result: CustomFieldValues = {};
  for (const def of definitions) {
    const raw = values[def.key];
    if (def.type === "boolean") {
      if (typeof raw === "boolean") result[def.key] = raw;
      else if (raw === "true") result[def.key] = true;
      else if (raw === "false") result[def.key] = false;
      continue;
    }
    if (isCustomFieldEmpty(def.type, raw)) continue;
    if (def.type === "number" || def.type === "currency") {
      const num = typeof raw === "number" ? raw : Number(String(raw).trim());
      if (Number.isFinite(num)) result[def.key] = num;
      continue;
    }
    result[def.key] = String(raw).trim();
  }
  return result;
}

export function validateCustomFieldValues(
  definitions: readonly CustomFieldDefinition[],
  values: CustomFieldValues,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const def of definitions) {
    const raw = values[def.key];
    const empty = isCustomFieldEmpty(def.type, raw);
    if (
      def.required &&
      (empty || (def.type === "boolean" && raw !== true && raw !== false))
    ) {
      errors[def.key] = "Este campo es obligatorio";
      continue;
    }
    if (empty) continue;

    const opts = def.options;
    if (def.type === "number" || def.type === "currency") {
      const num = typeof raw === "number" ? raw : Number(String(raw).trim());
      if (!Number.isFinite(num)) {
        errors[def.key] = "Ingresá un número válido";
        continue;
      }
      if (opts?.min !== undefined && num < opts.min) {
        errors[def.key] = `El valor mínimo es ${opts.min}`;
      } else if (opts?.max !== undefined && num > opts.max) {
        errors[def.key] = `El valor máximo es ${opts.max}`;
      }
    } else if (def.type === "email") {
      if (!isValidEmail(String(raw))) {
        errors[def.key] = "Ingresá un email válido";
      }
    } else if (def.type === "enum" && opts?.values?.length) {
      if (!opts.values.includes(String(raw))) {
        errors[def.key] = "Seleccioná una opción válida";
      }
    } else if (
      (def.type === "text" || def.type === "phone") &&
      opts?.maxLength !== undefined &&
      String(raw).trim().length > opts.maxLength
    ) {
      errors[def.key] = `Máximo ${opts.maxLength} caracteres`;
    }
  }
  return errors;
}

export function buildCustomFieldOptions(input: {
  type: CustomFieldType;
  enumValues: string;
  minVal: string;
  maxVal: string;
  maxLength: string;
  defaultValue: string;
}): CustomFieldOptions | undefined {
  const opts: CustomFieldOptions = {};
  if (input.type === "enum") {
    const parsed = input.enumValues
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsed.length > 0) opts.values = Array.from(new Set(parsed));
  }
  if (input.type === "number" || input.type === "currency") {
    if (input.minVal.trim() !== "" && Number.isFinite(Number(input.minVal)))
      opts.min = Number(input.minVal);
    if (input.maxVal.trim() !== "" && Number.isFinite(Number(input.maxVal)))
      opts.max = Number(input.maxVal);
  }
  if (
    input.type === "text" ||
    input.type === "email" ||
    input.type === "phone"
  ) {
    const len = Number(input.maxLength);
    if (input.maxLength.trim() !== "" && Number.isInteger(len) && len > 0)
      opts.maxLength = len;
  }
  if (input.defaultValue.trim() !== "") {
    if (
      input.type === "boolean" &&
      (input.defaultValue === "true" || input.defaultValue === "false")
    ) {
      opts.defaultValue = input.defaultValue === "true";
    } else if (
      (input.type === "number" || input.type === "currency") &&
      Number.isFinite(Number(input.defaultValue))
    ) {
      opts.defaultValue = Number(input.defaultValue);
    } else if (input.type !== "boolean") {
      opts.defaultValue = input.defaultValue.trim();
    }
  }
  return Object.keys(opts).length > 0 ? opts : undefined;
}

export function validateCustomFieldDraft(input: {
  label: string;
  key: string;
  type: CustomFieldType;
  enumValues: string;
  minVal: string;
  maxVal: string;
}): Record<string, string> {
  const next: Record<string, string> = {};
  if (!input.label.trim()) next.label = "La etiqueta es obligatoria";
  const cleanKey = input.key.trim();
  if (!cleanKey) next.key = "La clave es obligatoria";
  else if (!CUSTOM_FIELD_KEY_REGEX.test(cleanKey)) {
    next.key = "Debe empezar con letra minúscula y usar solo a-z, 0-9 o _";
  }
  if (
    input.type === "enum" &&
    input.enumValues.split(/[\n,]+/).every((s) => !s.trim())
  ) {
    next.enumValues = "Ingresá al menos una opción para la lista";
  }
  if (
    (input.type === "number" || input.type === "currency") &&
    input.minVal.trim() !== "" &&
    input.maxVal.trim() !== "" &&
    Number(input.minVal) > Number(input.maxVal)
  ) {
    next.maxVal = "El máximo debe ser mayor o igual al mínimo";
  }
  return next;
}

export function formatCustomFieldValue(
  def: CustomFieldDefinition,
  value: unknown,
): string {
  if (value === undefined || value === null || value === "") return "—";
  if (def.type === "boolean") return value ? "Sí" : "No";
  if (def.type === "currency") {
    const num = Number(value);
    return Number.isFinite(num) ? formatCurrency(num) : String(value);
  }
  if (def.type === "number") {
    const num = Number(value);
    return Number.isFinite(num) ? num.toLocaleString("es-AR") : String(value);
  }
  if (def.type === "date") {
    const str = String(value);
    const parsed = new Date(
      /^\d{4}-\d{2}-\d{2}$/.test(str) ? `${str}T12:00:00` : str,
    );
    return Number.isFinite(parsed.getTime())
      ? parsed.toLocaleDateString("es-AR")
      : str;
  }
  return String(value);
}
