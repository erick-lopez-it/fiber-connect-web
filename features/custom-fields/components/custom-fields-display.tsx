"use client";

import {
  type CustomFieldDefinition,
  type CustomFieldEntity,
  type CustomFieldValues,
  formatCustomFieldValue,
} from "../custom-fields.types";
import { useCustomFields } from "../hooks/use-custom-fields";

export interface CustomFieldsDisplayProps {
  entity: CustomFieldEntity;
  values?: CustomFieldValues | null;
  definitions?: readonly CustomFieldDefinition[];
  title?: string;
  hideEmpty?: boolean;
}

export default function CustomFieldsDisplay({
  entity,
  values,
  definitions: providedDefinitions,
  title = "Campos personalizados",
  hideEmpty = false,
}: CustomFieldsDisplayProps) {
  const { definitions: fetchedDefinitions, loading } = useCustomFields(entity, {
    enabled: providedDefinitions === undefined,
  });

  const definitions = providedDefinitions ?? fetchedDefinitions;
  if (
    (providedDefinitions === undefined && loading) ||
    definitions.length === 0
  ) {
    return null;
  }

  const safeValues = values ?? {};
  const visible = hideEmpty
    ? definitions.filter((def) => {
        const val = safeValues[def.key];
        return val !== undefined && val !== null && val !== "";
      })
    : definitions;

  if (visible.length === 0) return null;

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="flex items-center gap-2 min-w-0">
        <i className="t-tick t-tick-ink h-3.5!" aria-hidden="true" />
        <h4 className="text-[12.5px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
          {title}
        </h4>
      </div>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visible.map((def) => (
          <div
            key={def.id}
            className="rounded-[16px] bg-(--t-card-2) ring-1 ring-inset ring-(--t-line) px-3.5 py-2.5 flex flex-col gap-0.5 min-w-0"
          >
            <dt className="text-[11.5px] font-medium text-(--t-muted) truncate">
              {def.label}
            </dt>
            <dd className="text-[13px] font-semibold text-(--t-text) wrap-break-word">
              {formatCustomFieldValue(def, safeValues[def.key])}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
