"use client";

import { useMemo } from "react";
import { FiLock, FiRotateCcw, FiShield, FiSliders } from "react-icons/fi";
import {
  PERMISSION_MODULES,
  type PermissionModuleId,
  ROLE_PERMISSION_PRESETS,
  type RolePermissionMap,
  type RolePresetId,
} from "@/features/users/users-permissions";

export interface RolePermissionsMatrixProps {
  superAdminCount: number;
  adminCount: number;
  adminPermissions: RolePermissionMap;
  onApplyPreset: (presetId: RolePresetId, label: string) => void;
  onToggleModule: (moduleId: PermissionModuleId, allowed: boolean) => void;
  onRequestReset: () => void;
}

export function RolePermissionsMatrix({
  superAdminCount,
  adminCount,
  adminPermissions,
  onApplyPreset,
  onToggleModule,
  onRequestReset,
}: RolePermissionsMatrixProps) {
  const editableModules = useMemo(
    () => PERMISSION_MODULES.filter((m) => m.adminEditable),
    [],
  );

  const enabledAdminCount = useMemo(
    () => editableModules.filter((m) => adminPermissions[m.id]).length,
    [editableModules, adminPermissions],
  );

  const activePresetId = useMemo(() => {
    const match = ROLE_PERMISSION_PRESETS.find((preset) =>
      editableModules.every(
        (m) =>
          Boolean(preset.permissions[m.id]) === Boolean(adminPermissions[m.id]),
      ),
    );
    return match?.id ?? null;
  }, [editableModules, adminPermissions]);

  return (
    <div className="space-y-3 min-w-0">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          data-card
          className="t-card rounded-[22px] p-4 md:p-5 space-y-2 min-w-0"
        >
          <div className="t-chead">
            <span className="t-disc" aria-hidden="true">
              <FiShield className="size-4" />
            </span>
            <div className="flex-1 min-w-0">
              <span className="t-pill t-pill-primary">Super Administrador</span>
            </div>
            <span className="t-badge tabular-nums">
              {superAdminCount} {superAdminCount === 1 ? "usuario" : "usuarios"}
            </span>
          </div>
          <p className="text-[13px] text-(--t-muted)">
            Acceso sin restricciones a todos los módulos del panel
          </p>
        </div>

        <div
          data-card
          className="t-card rounded-[22px] p-4 md:p-5 space-y-2 min-w-0"
        >
          <div className="t-chead">
            <span className="t-disc" aria-hidden="true">
              <FiSliders className="size-4" />
            </span>
            <div className="flex-1 min-w-0">
              <span className="t-pill t-pill-neutral">Administrador</span>
            </div>
            <span className="t-badge tabular-nums">
              {adminCount} {adminCount === 1 ? "usuario" : "usuarios"}
            </span>
          </div>
          <p className="text-[13px] text-(--t-muted)">
            {enabledAdminCount} de {editableModules.length} módulos habilitados
          </p>
        </div>
      </div>

      <section
        data-card
        className="t-card rounded-[22px] overflow-hidden min-w-0"
      >
        <div className="px-4 md:px-5 py-4 border-b border-(--t-line) flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="t-chead min-w-0">
            <span className="t-disc" aria-hidden="true">
              <FiLock className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-(--t-text)">
                Permisos por rol
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Configurá los módulos disponibles para el rol Administrador
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ROLE_PERMISSION_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id, preset.label)}
                  className={`t-chip h-8 px-3 text-[12px] ${
                    active ? "t-chip-active" : ""
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button type="button" onClick={onRequestReset} className="t-btn-sm">
              <FiRotateCcw className="size-3.5" />
              Restaurar
            </button>
          </div>
        </div>

        <div className="divide-y divide-(--t-line) md:hidden">
          {PERMISSION_MODULES.map((mod) => {
            const adminAllowed = mod.adminEditable
              ? adminPermissions[mod.id]
              : false;
            return (
              <div
                key={mod.id}
                className="p-4 flex items-center justify-between gap-3 min-w-0"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13.5px] font-semibold text-(--t-text)">
                      {mod.label}
                    </p>
                    <span className="t-pill t-pill-neutral h-5 px-2 text-[10.5px]">
                      {mod.group}
                    </span>
                  </div>
                  <p className="text-[12px] text-(--t-muted)">
                    {mod.description}
                  </p>
                  <p className="text-[11px] font-semibold text-(--t-muted)">
                    Super Admin: siempre activo
                  </p>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1">
                  <span className="text-[10.5px] font-medium text-(--t-muted)">
                    Administrador
                  </span>
                  {mod.adminEditable ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={adminAllowed}
                      data-checked={adminAllowed}
                      aria-label={`${adminAllowed ? "Quitar" : "Habilitar"} ${mod.label} para Administrador`}
                      onClick={() => onToggleModule(mod.id, !adminAllowed)}
                      className="t-switch"
                    >
                      <span className="t-switch-thumb" />
                    </button>
                  ) : (
                    <span className="t-pill t-pill-neutral inline-flex">
                      <FiLock className="size-3" />
                      Restringido
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="t-table">
            <thead>
              <tr>
                <th>Módulo</th>
                <th>Área</th>
                <th>Super Admin</th>
                <th className="text-right">Administrador</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MODULES.map((mod) => {
                const adminAllowed = mod.adminEditable
                  ? adminPermissions[mod.id]
                  : false;
                return (
                  <tr key={mod.id}>
                    <td>
                      <p className="font-semibold text-(--t-text)">
                        {mod.label}
                      </p>
                      <p className="text-[12px] text-(--t-muted)">
                        {mod.description}
                      </p>
                    </td>
                    <td>
                      <span className="t-pill t-pill-neutral">{mod.group}</span>
                    </td>
                    <td>
                      <span className="t-pill t-pill-primary">
                        Siempre activo
                      </span>
                    </td>
                    <td className="text-right">
                      {mod.adminEditable ? (
                        <div className="inline-flex items-center justify-end gap-2.5">
                          <span className="text-[12px] text-(--t-muted) min-w-18 text-right">
                            {adminAllowed ? "Habilitado" : "Sin acceso"}
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={adminAllowed}
                            data-checked={adminAllowed}
                            aria-label={`${adminAllowed ? "Quitar" : "Habilitar"} ${mod.label} para Administrador`}
                            onClick={() =>
                              onToggleModule(mod.id, !adminAllowed)
                            }
                            className="t-switch"
                          >
                            <span className="t-switch-thumb" />
                          </button>
                        </div>
                      ) : (
                        <span className="t-pill t-pill-neutral inline-flex">
                          <FiLock className="size-3" />
                          Restringido
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
