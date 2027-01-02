"use client";

import {
  FiAlertTriangle,
  FiCheckCircle,
  FiDollarSign,
  FiPackage,
  FiPauseCircle,
  FiSlash,
} from "react-icons/fi";
import { formatCurrency } from "@/shared/utils/formatters";

export type StockChip =
  "ALL" | "ACTIVE" | "LOW_STOCK" | "OUT_OF_STOCK" | "INACTIVE";

export interface ProductInventoryCounts {
  ALL: number;
  ACTIVE: number;
  HEALTHY: number;
  LOW_STOCK: number;
  OUT_OF_STOCK: number;
  INACTIVE: number;
  STOCK_VALUE: number;
}

export interface ProductsInventoryStripProps {
  counts: ProductInventoryCounts;
  chipFilter: StockChip;
  onSelectFilter: (filter: StockChip) => void;
}

export function ProductsInventoryStrip({
  counts,
  chipFilter,
  onSelectFilter,
}: ProductsInventoryStripProps) {
  const optimalPct =
    counts.ALL > 0 ? Math.round((counts.HEALTHY / counts.ALL) * 100) : 0;

  const folders = [
    {
      id: "ALL",
      label: "Todos",
      icon: FiPackage,
      count: counts.ALL,
      tickClass: "t-tick-ink",
    },
    {
      id: "ACTIVE",
      label: "Activos",
      icon: FiCheckCircle,
      count: counts.ACTIVE,
      tickClass: "",
    },
    {
      id: "LOW_STOCK",
      label: "Stock bajo",
      icon: FiAlertTriangle,
      count: counts.LOW_STOCK,
      tickClass: "bg-(--t-warn)!",
    },
    {
      id: "OUT_OF_STOCK",
      label: "Sin stock",
      icon: FiSlash,
      count: counts.OUT_OF_STOCK,
      tickClass: "bg-(--t-bad)!",
    },
    {
      id: "INACTIVE",
      label: "Inactivos",
      icon: FiPauseCircle,
      count: counts.INACTIVE,
      tickClass: "t-tick-muted",
    },
  ] as const;

  return (
    <section className="grid grid-cols-1 gap-3.5 xl:grid-cols-12">
      <div
        data-card
        className="t-card-deep rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-4"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiDollarSign className="size-4" />
            </span>
            <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
              Stock valorizado
            </h2>
          </div>
          <span
            className={
              optimalPct > 0
                ? "t-badge t-badge-accent tabular-nums"
                : "t-badge tabular-nums"
            }
          >
            {optimalPct}% óptimo
          </span>
        </div>

        <div>
          <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
            {formatCurrency(counts.STOCK_VALUE)}
          </p>
          <p className="mt-1.5 text-[12px] text-(--t-muted)">
            {counts.ALL} {counts.ALL === 1 ? "producto" : "productos"} en
            catálogo · {counts.HEALTHY} con disponibilidad óptima
          </p>
        </div>

        <div className="h-1.5 rounded-full bg-(--t-card-2) overflow-hidden flex gap-0.5">
          {counts.ALL > 0 && (
            <>
              <div
                className="h-full bg-(--t-side-accent) transition-all duration-500"
                style={{ width: `${(counts.HEALTHY / counts.ALL) * 100}%` }}
              />
              <div
                className="h-full bg-(--t-warn) transition-all duration-500"
                style={{ width: `${(counts.LOW_STOCK / counts.ALL) * 100}%` }}
              />
              <div
                className="h-full bg-(--t-bad) transition-all duration-500"
                style={{
                  width: `${(counts.OUT_OF_STOCK / counts.ALL) * 100}%`,
                }}
              />
              <div
                className="h-full bg-(--t-line-2) transition-all duration-500"
                style={{ width: `${(counts.INACTIVE / counts.ALL) * 100}%` }}
              />
            </>
          )}
        </div>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0 xl:col-span-8"
      >
        <div className="t-chead justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiPackage className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[14.5px] font-semibold leading-tight text-(--t-text) truncate">
                Distribución del inventario
              </h2>
              <p className="text-[12px] text-(--t-muted) truncate">
                Seleccioná una categoría para filtrar el catálogo
              </p>
            </div>
          </div>
          <span className="t-badge tabular-nums shrink-0">
            {counts.ACTIVE} activos
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {folders.map((folder) => {
            const Icon = folder.icon;
            const active = chipFilter === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectFilter(folder.id)}
                className={`rounded-[16px] p-3 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 min-w-0 ${
                  active
                    ? "bg-(--t-primary) text-(--t-on-primary) shadow-sm"
                    : "bg-(--t-card-2) text-(--t-text) hover:bg-(--t-hover)"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {!active && (
                      <i
                        className={`t-tick h-3! ${folder.tickClass}`}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-[12px] font-semibold truncate ${
                        active ? "text-current" : "text-(--t-muted)"
                      }`}
                    >
                      {folder.label}
                    </span>
                  </div>
                  <Icon className="size-3.5 shrink-0 opacity-75" />
                </div>
                <span className="text-[22px] font-semibold leading-none tracking-[-0.02em] tabular-nums">
                  {folder.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
