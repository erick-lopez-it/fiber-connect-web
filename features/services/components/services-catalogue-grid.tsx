"use client";

import { FaTools } from "react-icons/fa";
import { FiEdit, FiTrash2 } from "react-icons/fi";
import type { Service } from "@/features/services/services.types";

export interface ServicesCatalogueGridProps {
  services: Service[];
  searchTerm: string;
  canManage: boolean;
  togglingId: string | null;
  demandByService: Map<string, { total: number; pending: number }>;
  onToggleActive: (service: Service) => void;
  onEdit: (service: Service) => void;
  onDelete: (id: string) => void;
}

export function ServicesCatalogueGrid({
  services,
  searchTerm,
  canManage,
  togglingId,
  demandByService,
  onToggleActive,
  onEdit,
  onDelete,
}: ServicesCatalogueGridProps) {
  if (services.length === 0) {
    return (
      <div className="t-card rounded-[22px] p-12 text-center text-(--t-muted)">
        {searchTerm
          ? "No se encontraron servicios"
          : "No hay servicios registrados"}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {services.map((service) => {
        const demand = demandByService.get(service.id)?.total ?? 0;
        return (
          <div
            key={service.id}
            data-card
            data-lift
            className="t-card rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className="t-disc">
                  <FaTools className="size-4" />
                </span>
                <span
                  className={`t-pill t-pill-dot ${
                    service.isActive ? "t-pill-good" : "t-pill-neutral"
                  }`}
                >
                  {service.isActive ? "Activo" : "Inactivo"}
                </span>
              </div>

              <div>
                <h3 className="text-[15px] font-semibold text-(--t-text)">
                  {service.name}
                </h3>
                <p className="text-[12.5px] text-(--t-muted) line-clamp-3 mt-1">
                  {service.description || "Sin descripción"}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-(--t-line) flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="t-badge tabular-nums shrink-0">
                  {demand} {demand === 1 ? "sol." : "sols."}
                </span>
                {canManage && (
                  <button
                    type="button"
                    disabled={togglingId === service.id}
                    onClick={() => onToggleActive(service)}
                    className="t-link text-[11.5px] disabled:opacity-50 truncate"
                  >
                    {service.isActive ? "Desactivar" : "Activar"}
                  </button>
                )}
              </div>
              {canManage && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEdit(service)}
                    className="rounded-[9px] flex items-center justify-center text-(--t-muted) size-8 hover:text-(--t-text) hover:bg-(--t-card-2)"
                    aria-label={`Editar ${service.name}`}
                  >
                    <FiEdit className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(service.id)}
                    className="rounded-[9px] flex items-center justify-center text-(--t-bad) size-8 hover:bg-(--t-bad-soft)"
                    aria-label={`Eliminar ${service.name}`}
                  >
                    <FiTrash2 className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
