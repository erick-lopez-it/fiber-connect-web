"use client";

import { FiEdit2, FiTrash2 } from "react-icons/fi";
import { StatusPill } from "@/shared/ui/status-pill";
import {
  CUSTOM_FIELD_TYPE_LABELS,
  type CustomFieldDefinition,
} from "../custom-fields.types";

interface CustomFieldsTableProps {
  definitions: readonly CustomFieldDefinition[];
  onEdit: (field: CustomFieldDefinition) => void;
  onDelete: (field: CustomFieldDefinition) => void;
}

export default function CustomFieldsTable({
  definitions,
  onEdit,
  onDelete,
}: CustomFieldsTableProps) {
  return (
    <div className="min-w-0 overflow-x-auto">
      <table className="t-table w-full">
        <thead>
          <tr>
            <th>Campo</th>
            <th>Clave</th>
            <th>Tipo</th>
            <th>Reglas</th>
            <th>Orden</th>
            <th className="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {definitions.map((def) => {
            const optionCount =
              def.type === "enum" ? (def.options?.values?.length ?? 0) : 0;

            return (
              <tr key={def.id} data-row>
                <td className="min-w-[180px]">
                  <div className="font-semibold text-(--t-text)">
                    {def.label}
                  </div>
                  {def.description && (
                    <p className="text-[12px] text-(--t-muted) mt-0.5 line-clamp-2">
                      {def.description}
                    </p>
                  )}
                </td>
                <td>
                  <code className="inline-block px-2 py-0.5 rounded-md bg-(--t-card-3) text-[12px] font-mono text-(--t-text) whitespace-nowrap">
                    {def.key}
                  </code>
                </td>
                <td>
                  <StatusPill tone="neutral" size="sm">
                    {CUSTOM_FIELD_TYPE_LABELS[def.type] ?? def.type}
                  </StatusPill>
                </td>
                <td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {def.required && (
                      <StatusPill tone="primary" size="sm">
                        Obligatorio
                      </StatusPill>
                    )}
                    {def.isPublic && (
                      <StatusPill tone="neutral" size="sm">
                        Público
                      </StatusPill>
                    )}
                    {optionCount > 0 && (
                      <StatusPill tone="neutral" size="sm">
                        {optionCount}{" "}
                        {optionCount === 1 ? "opción" : "opciones"}
                      </StatusPill>
                    )}
                    {!def.required && !def.isPublic && optionCount === 0 && (
                      <span className="text-[12px] text-(--t-muted)">
                        Opcional
                      </span>
                    )}
                  </div>
                </td>
                <td className="text-[13px] text-(--t-muted) tabular-nums">
                  {def.sortOrder}
                </td>
                <td>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(def)}
                      className="t-ibtn"
                      aria-label={`Editar ${def.label}`}
                      title="Editar"
                    >
                      <FiEdit2 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(def)}
                      className="t-ibtn text-(--t-bad)"
                      aria-label={`Eliminar ${def.label}`}
                      title="Eliminar"
                    >
                      <FiTrash2 className="size-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
