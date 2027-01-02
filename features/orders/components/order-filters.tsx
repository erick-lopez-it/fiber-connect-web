"use client";

import { FiSearch } from "react-icons/fi";

type OrderType = "ALL" | "PRODUCTS" | "SERVICES";

interface OrderFiltersProps {
  searchTerm: string;
  typeFilter: OrderType;
  statusFilter: string;
  statusCounts: Record<string, number>;
  onSearchChange: (value: string) => void;
  onTypeChange: (value: OrderType) => void;
  onStatusChange: (value: string) => void;
}

const STATUS_CHIPS = [
  { value: "ALL", label: "Todos" },
  { value: "PENDING", label: "Pendiente" },
  { value: "CONFIRMED", label: "Confirmada" },
  { value: "PROCESSING", label: "En proceso" },
  { value: "COMPLETED", label: "Completada" },
  { value: "CANCELLED", label: "Cancelada" },
] as const;

export default function OrderFilters({
  searchTerm,
  typeFilter,
  statusFilter,
  statusCounts,
  onSearchChange,
  onTypeChange,
  onStatusChange,
}: OrderFiltersProps) {
  return (
    <div
      data-card
      className="t-card rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-3 xl:flex-row xl:items-center"
    >
      <div className="flex flex-col gap-3 flex-1 min-w-0 lg:flex-row lg:items-center">
        <div className="relative w-full lg:max-w-xs shrink-0">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
          <input
            type="text"
            aria-label="Buscar órdenes"
            placeholder="Buscar por número, cliente o celular…"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="t-input t-input-search w-full"
          />
        </div>

        <div className="fc-chips-scroll flex flex-wrap items-center gap-1.5 min-w-0">
          {STATUS_CHIPS.map((chip) => {
            const active = statusFilter === chip.value;
            const count = statusCounts[chip.value] ?? 0;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => onStatusChange(chip.value)}
                className={`t-chip ${active ? "t-chip-active" : ""}`}
              >
                <span>{chip.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
                    active
                      ? "bg-white/15 text-current"
                      : "bg-(--t-card-3) text-(--t-muted)"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <select
        value={typeFilter}
        onChange={(e) => onTypeChange(e.target.value as OrderType)}
        aria-label="Filtrar por tipo de orden"
        className="t-select custom-select w-full sm:w-auto sm:min-w-42 shrink-0"
      >
        <option value="ALL">Todos los tipos</option>
        <option value="PRODUCTS">Productos</option>
        <option value="SERVICES">Servicios</option>
      </select>
    </div>
  );
}

export type { OrderType };
