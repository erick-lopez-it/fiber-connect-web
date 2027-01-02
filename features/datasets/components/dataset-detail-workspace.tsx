"use client";

import { useState } from "react";
import { FiBookmark, FiEdit2, FiGrid } from "react-icons/fi";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import type { ExportFormat } from "@/shared/utils/server-export";
import type {
  Dataset,
  DatasetAggregateRequest,
  NormalizedAggregateResult,
} from "../datasets.types";
import { getDatasetRecordsCount } from "../datasets.utils";
import { DatasetAggregatePanel } from "./dataset-aggregate-panel";
import { DatasetRecordsView } from "./dataset-records-view";

type DetailTab = "records" | "aggregate";

interface DatasetDetailWorkspaceProps {
  dataset: Dataset;
  exporting: boolean;
  onExport: (format: ExportFormat) => Promise<void>;
  onEdit: (dataset: Dataset) => void;
  onRecordsMutated: () => void;
  onAggregate: (
    id: string,
    body: DatasetAggregateRequest,
  ) => Promise<NormalizedAggregateResult>;
}

export function DatasetDetailWorkspace({
  dataset,
  exporting,
  onExport,
  onEdit,
  onRecordsMutated,
  onAggregate,
}: DatasetDetailWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("records");
  const recordsCount = getDatasetRecordsCount(dataset);

  return (
    <div className="xl:col-span-8 space-y-3 min-w-0">
      <section
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 space-y-4 min-w-0"
      >
        <div className="t-chead items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="t-disc">
              <FiGrid className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[19px] font-semibold leading-tight tracking-[-0.015em] text-(--t-text) truncate">
                  {dataset.name}
                </h2>
                {dataset.dashboardConfig?.pinned && (
                  <span className="t-pill t-pill-neutral">
                    <FiBookmark className="size-3" />
                    Fijado
                  </span>
                )}
              </div>
              {dataset.description && (
                <p className="mt-1 text-[13px] text-(--t-muted)">
                  {dataset.description}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onEdit(dataset)}
            className="t-btn-sm shrink-0"
          >
            <FiEdit2 className="size-3.5" />
            Editar
          </button>
        </div>

        <dl className="grid grid-cols-1 gap-3 border-t border-(--t-line) pt-4 sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-[12px] font-semibold text-(--t-muted)">
              Identificador
            </dt>
            <dd className="mt-0.5 font-mono text-[13.5px] font-semibold text-(--t-text) truncate">
              /{dataset.slug}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[12px] font-semibold text-(--t-muted)">
              Columnas
            </dt>
            <dd className="mt-0.5 text-[20px] font-semibold leading-tight tracking-[-0.02em] text-(--t-text) tabular-nums">
              {dataset.columns.length.toLocaleString("es-AR")}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[12px] font-semibold text-(--t-muted)">
              Registros
            </dt>
            <dd className="mt-0.5 text-[20px] font-semibold leading-tight tracking-[-0.02em] text-(--t-text) tabular-nums">
              {recordsCount.toLocaleString("es-AR")}
            </dd>
          </div>
        </dl>

        <DashboardTabs
          activeId={activeTab}
          onChange={setActiveTab}
          ariaLabel="Vistas del dataset"
          tabs={[
            { id: "records", label: "Registros" },
            { id: "aggregate", label: "Agregaciones" },
          ]}
        />
      </section>

      {activeTab === "records" ? (
        <DatasetRecordsView
          key={dataset.id}
          dataset={dataset}
          onExport={onExport}
          exporting={exporting}
          onRecordsMutated={onRecordsMutated}
        />
      ) : (
        <DatasetAggregatePanel
          key={dataset.id}
          dataset={dataset}
          onAggregate={onAggregate}
        />
      )}
    </div>
  );
}
