"use client";

import Link from "next/link";
import { FiPlus, FiSearch, FiUploadCloud } from "react-icons/fi";

export type DatasetFilter = "ALL" | "PINNED";

interface DatasetsToolbarHeaderProps {
  totalCount: number;
  pinnedCount: number;
  recordsTotal: number;
  searchTerm: string;
  filter: DatasetFilter;
  onSearchChange: (val: string) => void;
  onFilterChange: (val: DatasetFilter) => void;
  onNewDataset: () => void;
}

export function DatasetsToolbarHeader({
  totalCount,
  pinnedCount,
  recordsTotal,
  searchTerm,
  filter,
  onSearchChange,
  onFilterChange,
  onNewDataset,
}: DatasetsToolbarHeaderProps) {
  const kpis = [
    { label: "Datasets", value: totalCount },
    { label: "Fijados en el Dashboard", value: pinnedCount },
    { label: "Registros totales", value: recordsTotal },
  ];

  return (
    <>
      <header className="fc-phead">
        <div className="fc-phead-text">
          <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)">
            Datasets
          </h1>
          <p className="mt-1.5 text-[13.5px] sm:text-[14px] text-(--t-muted) tabular-nums">
            {totalCount} {totalCount === 1 ? "dataset" : "datasets"} ·{" "}
            {pinnedCount} {pinnedCount === 1 ? "fijado" : "fijados"} en el
            Dashboard · {recordsTotal.toLocaleString("es-AR")}{" "}
            {recordsTotal === 1 ? "registro" : "registros"}
          </p>
        </div>

        <div className="fc-phead-actions">
          <Link href="/dashboard/imports" className="t-btn">
            <FiUploadCloud className="size-4 shrink-0" />
            <span>Importar planilla</span>
          </Link>
          <button
            type="button"
            onClick={onNewDataset}
            className="t-btn-primary"
          >
            <FiPlus className="size-4 shrink-0" />
            <span>Nuevo dataset</span>
          </button>
        </div>
      </header>

      <section
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 min-w-0"
        aria-label="Resumen y filtros de datasets"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="flex items-center gap-3 min-w-0">
              <span className="t-tick t-tick-ink" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-(--t-muted) truncate">
                  {kpi.label}
                </p>
                <p className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-(--t-text) tabular-nums">
                  {kpi.value.toLocaleString("es-AR")}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-(--t-line) pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full min-w-0 sm:max-w-sm">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
            <input
              type="search"
              aria-label="Buscar datasets"
              placeholder="Buscar por nombre o slug…"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="t-input t-input-search w-full"
            />
          </div>

          <div className="fc-chips-scroll flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onFilterChange("ALL")}
              className={`t-chip tabular-nums ${filter === "ALL" ? "t-chip-active" : ""}`}
            >
              Todos ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => onFilterChange("PINNED")}
              className={`t-chip tabular-nums ${filter === "PINNED" ? "t-chip-active" : ""}`}
            >
              Fijados ({pinnedCount})
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
