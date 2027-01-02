"use client";

import { FiChevronDown, FiDownload, FiFileText, FiGrid } from "react-icons/fi";
import {
  DropdownMenu,
  DropdownMenuButton,
  DropdownMenuItem,
  DropdownMenuItems,
} from "@/shared/ui/dropdown-menu";

export interface ExportActionMenuProps {
  onExportXlsx: () => void | Promise<void>;
  onExportCsv: () => void | Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
  size?: "sm" | "md";
  align?: "left" | "right";
}

export function ExportActionMenu({
  onExportXlsx,
  onExportCsv,
  disabled = false,
  loading = false,
  label = "Exportar",
  size = "md",
  align = "right",
}: ExportActionMenuProps) {
  const isDisabled = disabled || loading;
  const triggerClass = size === "sm" ? "t-btn-sm" : "t-btn";

  return (
    <DropdownMenu className="relative inline-block">
      <DropdownMenuButton
        disabled={isDisabled}
        className={`${triggerClass} disabled:opacity-50 disabled:cursor-not-allowed`}
        ariaLabel={loading ? "Exportando archivo" : label}
      >
        <FiDownload
          className={`shrink-0 ${size === "sm" ? "size-3.5" : "size-4"} ${loading ? "animate-pulse" : ""}`}
          aria-hidden="true"
        />
        <span>{loading ? "Exportando..." : label}</span>
        <FiChevronDown className="size-3.5 opacity-70" aria-hidden="true" />
      </DropdownMenuButton>

      <DropdownMenuItems
        align={align}
        className="w-64 rounded-[20px] bg-(--t-raised) p-1.5 shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] focus:outline-none"
      >
        <DropdownMenuItem>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => {
              if (!isDisabled) void onExportXlsx();
            }}
            className="w-full flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-(--t-card-2) focus:bg-(--t-card-2) focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-(--t-good-soft) text-(--t-good)">
              <FiGrid className="size-4" aria-hidden="true" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-[13px] font-semibold text-(--t-text) leading-tight">
                Excel
              </span>
              <span className="text-[11.5px] text-(--t-muted) leading-snug mt-0.5">
                Planilla con estilos y resumen
              </span>
            </span>
          </button>
        </DropdownMenuItem>

        <DropdownMenuItem>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => {
              if (!isDisabled) void onExportCsv();
            }}
            className="w-full flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-(--t-card-2) focus:bg-(--t-card-2) focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-(--t-card-3) text-(--t-text)">
              <FiFileText className="size-4" aria-hidden="true" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-[13px] font-semibold text-(--t-text) leading-tight">
                CSV
              </span>
              <span className="text-[11.5px] text-(--t-muted) leading-snug mt-0.5">
                Texto separado por punto y coma
              </span>
            </span>
          </button>
        </DropdownMenuItem>
      </DropdownMenuItems>
    </DropdownMenu>
  );
}
