"use client";

import {
  FiBookmark,
  FiDatabase,
  FiEdit2,
  FiFile,
  FiFileText,
  FiMoreHorizontal,
  FiTrash2,
} from "react-icons/fi";
import {
  DropdownMenu,
  DropdownMenuButton,
  DropdownMenuItem,
  DropdownMenuItems,
} from "@/shared/ui/dropdown-menu";
import type { ExportFormat } from "@/shared/utils/server-export";
import type { Dataset } from "../datasets.types";
import { getDatasetRecordsCount } from "../datasets.utils";

interface DatasetListSidebarProps {
  datasets: Dataset[];
  selectedId: string | null;
  exportingId: string | null;
  isSuperAdmin: boolean;
  onSelect: (id: string) => void;
  onExport: (dataset: Dataset, format: ExportFormat) => void;
  onEdit: (dataset: Dataset) => void;
  onRequestDelete: (dataset: Dataset, hard: boolean) => void;
}

const MENU_ITEM =
  "flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12.5px] font-medium text-(--t-text) transition-colors hover:bg-(--t-card-2) disabled:opacity-50";
const MENU_ITEM_DANGER =
  "flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12.5px] font-medium text-(--t-bad) transition-colors hover:bg-(--t-bad)/10";

export function DatasetListSidebar({
  datasets,
  selectedId,
  exportingId,
  isSuperAdmin,
  onSelect,
  onExport,
  onEdit,
  onRequestDelete,
}: DatasetListSidebarProps) {
  return (
    <section
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 min-w-0 xl:col-span-4 self-start"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiDatabase className="size-4" />
          </span>
          <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
            Tus datasets
          </h2>
        </div>
        <span className="t-badge tabular-nums">{datasets.length}</span>
      </div>

      <div className="mt-3 space-y-1">
        {datasets.map((ds) => {
          const active = ds.id === selectedId;
          const isExporting = exportingId === ds.id;
          const recordsCount = getDatasetRecordsCount(ds);

          return (
            <div
              key={ds.id}
              className={`flex items-start gap-2 rounded-[16px] px-3 py-3 transition-colors ${
                active ? "bg-(--t-card-2)" : "hover:bg-(--t-hover)"
              }`}
            >
              <span
                aria-hidden="true"
                className={`t-tick mt-0.5 ${active ? "t-tick-ink" : "t-tick-muted"}`}
              />
              <button
                type="button"
                onClick={() => onSelect(ds.id)}
                aria-current={active ? "true" : undefined}
                className="min-w-0 flex-1 text-left space-y-1"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <p className="text-[14.5px] font-semibold text-(--t-text) truncate">
                    {ds.name}
                  </p>
                  {ds.dashboardConfig?.pinned && (
                    <span className="t-pill t-pill-neutral shrink-0">
                      <FiBookmark className="size-3" />
                      Fijado
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] font-mono text-(--t-muted) truncate">
                  /{ds.slug}
                </p>
                {ds.description && (
                  <p className="text-[12px] text-(--t-muted) line-clamp-2">
                    {ds.description}
                  </p>
                )}
                <p className="pt-0.5 text-[11.5px] text-(--t-muted) tabular-nums">
                  {ds.columns.length}{" "}
                  {ds.columns.length === 1 ? "columna" : "columnas"} ·{" "}
                  {recordsCount.toLocaleString("es-AR")}{" "}
                  {recordsCount === 1 ? "registro" : "registros"}
                </p>
              </button>

              <DropdownMenu className="relative shrink-0">
                <DropdownMenuButton
                  ariaLabel={`Opciones de ${ds.name}`}
                  className="t-ibtn size-8"
                >
                  <FiMoreHorizontal className="size-4" />
                </DropdownMenuButton>

                <DropdownMenuItems
                  align="right"
                  className="w-52 rounded-[18px] bg-(--t-raised) p-1.5 shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] focus:outline-none"
                >
                  <DropdownMenuItem>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onExport(ds, "xlsx")}
                      className={MENU_ITEM}
                    >
                      <FiFile className="size-3.5 text-(--t-muted)" />
                      Exportar Excel
                    </button>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => onExport(ds, "csv")}
                      className={MENU_ITEM}
                    >
                      <FiFileText className="size-3.5 text-(--t-muted)" />
                      Exportar CSV
                    </button>
                  </DropdownMenuItem>

                  <hr className="my-1 border-0 border-t border-(--t-line)" />

                  <DropdownMenuItem>
                    <button
                      type="button"
                      onClick={() => onEdit(ds)}
                      className={MENU_ITEM}
                    >
                      <FiEdit2 className="size-3.5 text-(--t-muted)" />
                      Editar
                    </button>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(ds, false)}
                      className={MENU_ITEM_DANGER}
                    >
                      <FiTrash2 className="size-3.5" />
                      Eliminar
                    </button>
                  </DropdownMenuItem>
                  {isSuperAdmin && (
                    <DropdownMenuItem>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(ds, true)}
                        className={MENU_ITEM_DANGER}
                      >
                        <FiTrash2 className="size-3.5" />
                        Purgar definitivo
                      </button>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuItems>
              </DropdownMenu>
            </div>
          );
        })}
      </div>
    </section>
  );
}
