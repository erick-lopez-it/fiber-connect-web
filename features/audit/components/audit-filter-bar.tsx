"use client";

import { FiFilter } from "react-icons/fi";

const QUICK_ACTIONS = [
  { value: "", label: "Todas" },
  { value: "CREATE", label: "Creados" },
  { value: "UPDATE", label: "Actualizados" },
  { value: "DELETE", label: "Eliminados" },
  { value: "SECURITY", label: "Seguridad" },
] as const;

export interface AuditFilterBarProps {
  entityFilter: string;
  actionFilter: string;
  startDate: string;
  endDate: string;
  onEntityChange: (value: string) => void;
  onActionChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onApply: (nextAction?: string) => void;
}

export function AuditFilterBar({
  entityFilter,
  actionFilter,
  startDate,
  endDate,
  onEntityChange,
  onActionChange,
  onStartDateChange,
  onEndDateChange,
  onApply,
}: AuditFilterBarProps) {
  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 space-y-3 min-w-0"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="t-disc" aria-hidden="true">
          <FiFilter className="size-4" />
        </span>

        <select
          value={entityFilter}
          onChange={(e) => onEntityChange(e.target.value)}
          aria-label="Filtrar por entidad"
          className="t-select custom-select min-w-0 w-full sm:w-auto sm:min-w-47.5"
        >
          <option value="">Todas las entidades</option>
          <option value="Auth">Autenticación</option>
          <option value="RefreshToken">Sesiones</option>
          <option value="User">Usuarios</option>
          <option value="Product">Productos</option>
          <option value="Service">Servicios</option>
          <option value="Order">Órdenes</option>
          <option value="Quote">Presupuestos</option>
          <option value="Customer">Clientes</option>
          <option value="WhatsAppTemplate">Plantillas WhatsApp</option>
          <option value="CompanySettings">Configuración</option>
          <option value="RolePermission">Permisos de rol</option>
          <option value="ApiKey">API Keys</option>
          <option value="ContactMessage">Contacto</option>
          <option value="WebhookEndpoint">Webhooks</option>
          <option value="Dataset">Datasets</option>
          <option value="CustomField">Campos personalizados</option>
          <option value="ImportBatch">Importaciones</option>
        </select>

        <select
          value={actionFilter}
          onChange={(e) => onActionChange(e.target.value)}
          aria-label="Filtrar por acción"
          className="t-select custom-select min-w-0 w-full sm:w-auto sm:min-w-45"
        >
          <option value="">Todas las acciones</option>
          <option value="CREATE">Creados</option>
          <option value="UPDATE">Actualizados</option>
          <option value="DELETE">Eliminados</option>
          <option value="READ">Consultas</option>
          <option value="SECURITY">Seguridad</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          aria-label="Fecha desde"
          className="t-input h-10 min-w-36 flex-1 sm:flex-none sm:w-auto text-[13px]"
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          aria-label="Fecha hasta"
          className="t-input h-10 min-w-36 flex-1 sm:flex-none sm:w-auto text-[13px]"
        />

        <button
          type="button"
          onClick={() => onApply()}
          className="t-btn-primary"
        >
          Filtrar
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-(--t-line) pt-3">
        {QUICK_ACTIONS.map((item) => {
          const active = actionFilter === item.value;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onActionChange(item.value);
                onApply(item.value);
              }}
              className={`t-chip ${active ? "t-chip-active" : ""}`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
