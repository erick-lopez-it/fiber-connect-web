"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  type CustomFieldEntity,
  type CustomFieldValues,
  extractCustomFields,
  sanitizeCustomFieldValues,
  validateCustomFieldValues,
} from "../custom-fields.types";
import { useCustomFields } from "./use-custom-fields";

export function useEntityCustomFieldsForm(
  entity: CustomFieldEntity,
  initialRecord?: unknown,
) {
  const { definitions } = useCustomFields(entity);
  const [values, setValues] = useState<CustomFieldValues>(() =>
    extractCustomFields(initialRecord),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const initialJsonRef = useRef(
    JSON.stringify(extractCustomFields(initialRecord)),
  );

  const isDirty = JSON.stringify(values) !== initialJsonRef.current;

  const reset = useCallback((next: CustomFieldValues = {}) => {
    initialJsonRef.current = JSON.stringify(next);
    setValues(next);
    setErrors({});
  }, []);

  const updateValues = useCallback((next: CustomFieldValues) => {
    setValues(next);
    setErrors((prev) => (Object.keys(prev).length > 0 ? {} : prev));
  }, []);

  const validate = useCallback((): Record<string, string> => {
    if (definitions.length === 0) {
      setErrors({});
      return {};
    }
    const next = validateCustomFieldValues(definitions, values);
    setErrors(next);
    return next;
  }, [definitions, values]);

  const buildPayload = useCallback((): CustomFieldValues | undefined => {
    if (definitions.length === 0) return undefined;
    const cleaned = sanitizeCustomFieldValues(definitions, values);
    if (Object.keys(cleaned).length > 0 || initialJsonRef.current !== "{}") {
      return cleaned;
    }
    return undefined;
  }, [definitions, values]);

  return {
    definitions,
    values,
    errors,
    isDirty,
    hasInitialValues: initialJsonRef.current !== "{}",
    reset,
    updateValues,
    validate,
    buildPayload,
  };
}

export function useHydrateEntityCustomFields(
  enabled: boolean,
  fetcher: () => Promise<unknown>,
  onLoaded: (values: CustomFieldValues) => void,
) {
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void fetcherRef
      .current()
      .then((res) => {
        if (!active) return;
        const remote = extractCustomFields(res);
        if (Object.keys(remote).length > 0) {
          onLoadedRef.current(remote);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [enabled]);
}
