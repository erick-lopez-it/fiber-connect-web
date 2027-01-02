"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { FiX } from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";
import {
  columnsToDraft,
  type DatasetFormErrors,
  validateAndBuildDatasetInput,
} from "../dataset-form.utils";
import type {
  Dataset,
  DatasetChartType,
  DatasetDateTrunc,
  DatasetInput,
  DatasetMetricOp,
} from "../datasets.types";
import { slugifyDatasetName } from "../datasets.utils";
import {
  createEmptyDraftColumn,
  DatasetColumnEditor,
  type DraftDatasetColumn,
} from "./dataset-column-editor";
import { DatasetDashboardConfigFields } from "./dataset-dashboard-config-fields";

interface DatasetFormModalProps {
  isOpen: boolean;
  editingDataset: Dataset | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: DatasetInput) => Promise<void> | void;
}

export function DatasetFormModal({
  isOpen,
  editingDataset,
  isSubmitting,
  onClose,
  onSubmit,
}: DatasetFormModalProps) {
  const titleId = useId();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [columns, setColumns] = useState<DraftDatasetColumn[]>([
    createEmptyDraftColumn(),
  ]);
  const [externalKeyColumn, setExternalKeyColumn] = useState("");
  const [pinned, setPinned] = useState(false);
  const [chartType, setChartType] = useState<DatasetChartType>("kpi");
  const [metricOp, setMetricOp] = useState<DatasetMetricOp>("count");
  const [metricColumn, setMetricColumn] = useState("");
  const [groupBy, setGroupBy] = useState("");
  const [dateTrunc, setDateTrunc] = useState<DatasetDateTrunc | "">("");
  const [errors, setErrors] = useState<DatasetFormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    const cfg = editingDataset?.dashboardConfig;
    setName(editingDataset?.name ?? "");
    setSlug(editingDataset?.slug ?? "");
    setSlugTouched(Boolean(editingDataset));
    setDescription(editingDataset?.description ?? "");
    setColumns(
      editingDataset
        ? columnsToDraft(editingDataset.columns)
        : [createEmptyDraftColumn()],
    );
    setExternalKeyColumn(editingDataset?.externalKeyColumn ?? "");
    setPinned(Boolean(cfg?.pinned));
    setChartType(cfg?.chartType ?? "kpi");
    setMetricOp(cfg?.metricOp ?? "count");
    setMetricColumn(cfg?.metricColumn ?? "");
    setGroupBy(cfg?.groupBy ?? "");
    setDateTrunc(cfg?.dateTrunc ?? "");
    setErrors({});
  }, [isOpen, editingDataset]);

  const validColumns = useMemo(
    () => columns.filter((c) => c.key.trim().length > 0),
    [columns],
  );
  const numericColumns = useMemo(
    () =>
      validColumns.filter((c) => c.type === "number" || c.type === "currency"),
    [validColumns],
  );

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingDataset && !slugTouched) setSlug(slugifyDatasetName(val));
    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { errors: nextErrors, payload } = validateAndBuildDatasetInput({
      name,
      slug,
      description,
      columns,
      externalKeyColumn,
      pinned,
      chartType,
      metricOp,
      metricColumn,
      groupBy,
      dateTrunc,
    });
    setErrors(nextErrors);
    if (!payload) return;
    await onSubmit(payload);
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      dismissible={!isSubmitting}
      ariaLabelledBy={titleId}
      className="w-full max-w-3xl"
    >
      <div className="modal-container relative p-6 w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2
            id={titleId}
            className="text-[20px] font-semibold tracking-[-0.015em] text-(--t-text)"
          >
            {editingDataset ? "Editar dataset" : "Nuevo dataset"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="t-ibtn size-8"
            aria-label="Cerrar"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="ds-name" className="t-field-label">
                Nombre
              </label>
              <input
                id="ds-name"
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                aria-invalid={Boolean(errors.name)}
                className="t-input w-full"
              />
              {errors.name && (
                <span
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {errors.name}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="ds-slug" className="t-field-label">
                Slug
              </label>
              <input
                id="ds-slug"
                type="text"
                aria-describedby="ds-slug-help"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase());
                  if (errors.slug)
                    setErrors((prev) => ({ ...prev, slug: undefined }));
                }}
                aria-invalid={Boolean(errors.slug)}
                className="t-input w-full font-mono text-[13px]"
              />
              <p id="ds-slug-help" className="t-field-help">
                Identificador único en minúsculas, sin espacios.
              </p>
              {errors.slug && (
                <span
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {errors.slug}
                </span>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="ds-desc" className="t-field-label">
              <span>Descripción</span>
              <span className="t-field-optional">Opcional</span>
            </label>
            <textarea
              id="ds-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="t-textarea w-full"
            />
          </div>

          <DatasetColumnEditor
            columns={columns}
            onChange={(next) => {
              setColumns(next);
              if (errors.columns)
                setErrors((prev) => ({ ...prev, columns: undefined }));
            }}
            error={errors.columns}
          />

          <DatasetDashboardConfigFields
            validColumns={validColumns}
            numericColumns={numericColumns}
            externalKeyColumn={externalKeyColumn}
            onExternalKeyChange={setExternalKeyColumn}
            pinned={pinned}
            onPinnedChange={setPinned}
            chartType={chartType}
            onChartTypeChange={setChartType}
            metricOp={metricOp}
            onMetricOpChange={setMetricOp}
            metricColumn={metricColumn}
            onMetricColumnChange={(val) => {
              setMetricColumn(val);
              if (errors.metricColumn)
                setErrors((prev) => ({ ...prev, metricColumn: undefined }));
            }}
            groupBy={groupBy}
            onGroupByChange={setGroupBy}
            dateTrunc={dateTrunc}
            onDateTruncChange={setDateTrunc}
            metricColumnError={errors.metricColumn}
          />

          <div className="t-modal-footer">
            <button type="button" onClick={onClose} className="t-btn">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="t-btn-primary disabled:opacity-50"
            >
              {isSubmitting
                ? "Guardando…"
                : editingDataset
                  ? "Guardar cambios"
                  : "Crear dataset"}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
