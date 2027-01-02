"use client";

import { FiEdit, FiLock, FiSearch, FiTrash2, FiUsers } from "react-icons/fi";
import type { User, UserRole } from "@/features/users/users.types";
import { getRoleLabel } from "@/features/users/users-roles";
import { getInitials } from "@/shared/utils/formatters";

export type RoleFilter = "ALL" | "SUPER_ADMIN" | "ADMIN";

const ROLE_CHIPS = [
  { id: "ALL", label: "Todos" },
  { id: "SUPER_ADMIN", label: "Super Admin" },
  { id: "ADMIN", label: "Administrador" },
] as const;

export interface UsersListViewProps {
  users: User[];
  counts: Record<RoleFilter, number>;
  searchTerm: string;
  roleFilter: RoleFilter;
  currentUserId?: string;
  onSearchChange: (value: string) => void;
  onRoleFilterChange: (filter: RoleFilter) => void;
  onEdit: (user: User) => void;
  onRequestDelete: (user: User) => void;
  onRequestRoleChange: (user: User, nextRole: UserRole) => void;
}

export function UsersListView({
  users,
  counts,
  searchTerm,
  roleFilter,
  currentUserId,
  onSearchChange,
  onRoleFilterChange,
  onEdit,
  onRequestDelete,
  onRequestRoleChange,
}: UsersListViewProps) {
  const emptyMessage = searchTerm
    ? "No se encontraron usuarios"
    : "No hay usuarios registrados";

  const renderRole = (user: User, isSelf: boolean, className: string) =>
    isSelf ? (
      <span
        className={`t-pill ${
          user.role === "SUPER_ADMIN" ? "t-pill-primary" : "t-pill-neutral"
        }`}
      >
        <FiLock className="size-3 shrink-0" />
        {getRoleLabel(user.role)}
      </span>
    ) : (
      <select
        aria-label={`Rol de ${user.email}`}
        value={user.role}
        onChange={(e) => {
          const nextRole = e.target.value as UserRole;
          if (nextRole !== user.role) onRequestRoleChange(user, nextRole);
        }}
        className={className}
      >
        <option value="ADMIN">Administrador</option>
        <option value="SUPER_ADMIN">Super administrador</option>
      </select>
    );

  const renderActions = (user: User, isSelf: boolean) => (
    <div className="flex items-center justify-end gap-1 shrink-0">
      <button
        type="button"
        onClick={() => onEdit(user)}
        className="t-ibtn"
        title="Editar"
        aria-label={`Editar ${user.email}`}
      >
        <FiEdit className="size-4" />
      </button>
      {!isSelf && (
        <button
          type="button"
          onClick={() => onRequestDelete(user)}
          className="t-ibtn text-(--t-bad)"
          title="Eliminar"
          aria-label={`Eliminar ${user.email}`}
        >
          <FiTrash2 className="size-4" />
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-3 min-w-0">
      <div className="t-card rounded-[22px] p-3.5 md:p-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center min-w-0">
        <div className="relative w-full sm:max-w-xs min-w-0">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
          <input
            type="text"
            aria-label="Buscar usuarios"
            placeholder="Buscar usuarios…"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="t-input t-input-search w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {ROLE_CHIPS.map((chip) => {
            const active = roleFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onRoleFilterChange(chip.id)}
                className={`t-chip ${active ? "t-chip-active" : ""}`}
              >
                <span>{chip.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
                    active
                      ? "bg-(--t-on-pill)/15 text-current"
                      : "bg-(--t-card-2) text-(--t-muted)"
                  }`}
                >
                  {counts[chip.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 md:hidden min-w-0">
        {users.length === 0 ? (
          <div className="t-card rounded-[22px] p-10 text-center text-(--t-muted)">
            {emptyMessage}
          </div>
        ) : (
          users.map((user) => {
            const isSelf = user.id === currentUserId;
            return (
              <div
                key={user.id}
                data-card
                className="t-card rounded-[22px] p-4 space-y-3 min-w-0"
              >
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="rounded-full size-9 bg-(--t-card-3) text-(--t-text) text-[12px] font-bold flex items-center justify-center shrink-0">
                      {getInitials(user.name, user.email)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-(--t-text) truncate">
                        {user.name || "-"} {isSelf ? "· Vos" : ""}
                      </p>
                      <p className="text-[12px] text-(--t-muted) truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  {renderActions(user, isSelf)}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-(--t-line) min-w-0">
                  {renderRole(
                    user,
                    isSelf,
                    "t-select custom-select h-9 text-[13px] min-w-0 flex-1",
                  )}
                  <span className="text-[11.5px] text-(--t-muted) shrink-0">
                    {new Date(user.createdAt).toLocaleDateString("es-AR")}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <section
        data-card
        className="hidden md:block t-card rounded-[22px] overflow-hidden min-w-0"
      >
        <div className="t-chead px-5 pt-4 pb-3 border-b border-(--t-line)">
          <span className="t-disc" aria-hidden="true">
            <FiUsers className="size-4" />
          </span>
          <h2 className="text-[15px] font-semibold text-(--t-text) flex-1 min-w-0 truncate">
            Miembros del equipo
          </h2>
          <span className="t-badge">{users.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="t-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th className="fc-hide-md">Email</th>
                <th>Rol</th>
                <th className="fc-hide-md">Fecha de creación</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-(--t-muted)"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isSelf = user.id === currentUserId;
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="rounded-full size-8 bg-(--t-card-3) text-(--t-text) text-[11.5px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(user.name, user.email)}
                          </span>
                          <div className="min-w-0">
                            <span className="font-semibold text-(--t-text)">
                              {user.name || "-"}
                            </span>
                            {isSelf && (
                              <span className="ml-1.5 text-[11px] font-semibold text-(--t-muted)">
                                · Vos
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="fc-hide-md text-(--t-text)">
                        {user.email}
                      </td>
                      <td>
                        {renderRole(
                          user,
                          isSelf,
                          "t-select custom-select h-9 text-[12.5px] min-w-40",
                        )}
                      </td>
                      <td className="fc-hide-md text-(--t-muted)">
                        {new Date(user.createdAt).toLocaleDateString("es-AR")}
                      </td>
                      <td className="text-right">
                        {renderActions(user, isSelf)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
