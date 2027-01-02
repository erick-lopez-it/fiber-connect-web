"use client";

import { FiEdit, FiTrash2 } from "react-icons/fi";
import type { Service } from "@/features/services/services.types";

export interface ServicesTableViewProps {
  services: Service[];
  searchTerm: string;
  canManage: boolean;
  onEdit: (service: Service) => void;
  onDelete: (id: string) => void;
}

export function ServicesTableView({
  services,
  searchTerm,
  canManage,
  onEdit,
  onDelete,
}: ServicesTableViewProps) {
  return (
    <div data-card className="t-card rounded-[22px] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="t-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Estado</th>
              {canManage && <th className="text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {services.length === 0 ? (
              <tr>
                <td
                  colSpan={canManage ? 4 : 3}
                  className="py-12 text-center text-(--t-muted)"
                >
                  {searchTerm
                    ? "No se encontraron servicios"
                    : "No hay servicios registrados"}
                </td>
              </tr>
            ) : (
              services.map((service) => (
                <tr key={service.id}>
                  <td className="font-semibold text-(--t-text)">
                    {service.name}
                  </td>
                  <td className="text-(--t-muted) max-w-lg truncate">
                    {service.description || "-"}
                  </td>
                  <td>
                    <span
                      className={`t-pill t-pill-dot ${
                        service.isActive ? "t-pill-good" : "t-pill-neutral"
                      }`}
                    >
                      {service.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  {canManage && (
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(service)}
                          className="rounded-[9px] flex items-center justify-center text-(--t-muted) transition-colors size-8 hover:text-(--t-text) hover:bg-(--t-well)"
                          title="Editar"
                          aria-label={`Editar ${service.name}`}
                        >
                          <FiEdit className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(service.id)}
                          className="rounded-[9px] flex items-center justify-center text-(--t-bad) transition-colors size-8 hover:bg-(--t-bad-soft)"
                          title="Eliminar"
                          aria-label={`Eliminar ${service.name}`}
                        >
                          <FiTrash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
