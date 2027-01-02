"use client";

import { useEffect, useId, useState } from "react";
import { FiAlertTriangle, FiX } from "react-icons/fi";
import type { User, UserRole } from "@/features/users/users.types";
import { getRoleLabel } from "@/features/users/users-roles";
import ConfirmModal from "@/shared/ui/confirm-modal";
import ModalDialog from "@/shared/ui/modal-dialog";

export type SuperAdminGuardAction =
  | { kind: "delete"; target: User }
  | { kind: "role"; target: User; newRole: UserRole }
  | {
      kind: "edit";
      target: User;
      payload: { name?: string; password?: string };
    };

export interface UsersConfirmModalsProps {
  deleteConfirmId: string | null;
  deletingSuperAdmin: boolean;
  onCloseDelete: () => void;
  onConfirmDelete: (id: string) => void;
  roleChange: { userId: string; newRole: UserRole } | null;
  demotingSuperAdmin: boolean;
  onCloseRoleChange: () => void;
  onConfirmRoleChange: () => void;
  resetPermsConfirm: boolean;
  onCloseResetPerms: () => void;
  onConfirmResetPerms: () => void;
  superAdminGuard: SuperAdminGuardAction | null;
  isGuardSubmitting: boolean;
  onCloseSuperAdminGuard: () => void;
  onConfirmSuperAdminGuard: () => Promise<void>;
}

function getGuardCopy(action: SuperAdminGuardAction) {
  const displayName = action.target.name || action.target.email;
  if (action.kind === "delete") {
    return {
      title: "Eliminar super administrador",
      cta: "Eliminar super admin",
      lead: "Vas a eliminar la cuenta",
      tail: `de ${displayName} (${action.target.email}). La API rechazará la operación si es el último SUPER_ADMIN activo. Esta acción no se puede deshacer.`,
    };
  }
  if (action.kind === "role") {
    return {
      title: "Quitar rol de super administrador",
      cta: "Confirmar cambio de rol",
      lead: "Vas a quitar el rol",
      tail: `a ${displayName} (${action.target.email}) y asignarle ${getRoleLabel(action.newRole)}. La API rechazará la operación si es el último SUPER_ADMIN activo.`,
    };
  }
  if (action.payload.password) {
    return {
      title: "Cambiar contraseña de super administrador",
      cta: "Confirmar cambios",
      lead: "Vas a modificar la cuenta",
      tail: `de ${displayName} (${action.target.email}) y sobrescribir su contraseña de acceso.`,
    };
  }
  return {
    title: "Modificar super administrador",
    cta: "Confirmar cambios",
    lead: "Vas a modificar los datos de otra cuenta",
    tail: `(${action.target.email}).`,
  };
}

export function UsersConfirmModals({
  deleteConfirmId,
  deletingSuperAdmin,
  onCloseDelete,
  onConfirmDelete,
  roleChange,
  demotingSuperAdmin,
  onCloseRoleChange,
  onConfirmRoleChange,
  resetPermsConfirm,
  onCloseResetPerms,
  onConfirmResetPerms,
  superAdminGuard,
  isGuardSubmitting,
  onCloseSuperAdminGuard,
  onConfirmSuperAdminGuard,
}: UsersConfirmModalsProps) {
  const guardTitleId = useId();
  const guardDescId = useId();
  const guardInputId = useId();
  const [guardInput, setGuardInput] = useState("");

  useEffect(() => {
    if (superAdminGuard) {
      setGuardInput("");
    }
  }, [superAdminGuard]);

  const emailMatches = Boolean(
    superAdminGuard &&
      guardInput.trim().toLowerCase() ===
        superAdminGuard.target.email.toLowerCase(),
  );
  const guardCopy = superAdminGuard ? getGuardCopy(superAdminGuard) : null;

  const handleGuardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!superAdminGuard || isGuardSubmitting || !emailMatches) return;
    await onConfirmSuperAdminGuard();
  };

  return (
    <>
      <ConfirmModal
        isOpen={Boolean(deleteConfirmId)}
        onClose={onCloseDelete}
        onConfirm={() => {
          if (deleteConfirmId) onConfirmDelete(deleteConfirmId);
        }}
        title={
          deletingSuperAdmin
            ? "Eliminar super administrador"
            : "Confirmar eliminación"
        }
        message={
          deletingSuperAdmin
            ? "Vas a eliminar una cuenta SUPER_ADMIN. La API rechazará la operación si es el último SUPER_ADMIN activo. Esta acción no se puede deshacer."
            : "¿Estás seguro de que deseas eliminar este usuario? Esta acción no se puede deshacer."
        }
        confirmText="Eliminar"
        type="danger"
      />

      <ConfirmModal
        isOpen={Boolean(roleChange)}
        onClose={onCloseRoleChange}
        onConfirm={onConfirmRoleChange}
        title="Cambiar rol"
        message={
          roleChange
            ? demotingSuperAdmin
              ? `Vas a quitar el rol SUPER_ADMIN a esta cuenta y asignarle ${getRoleLabel(roleChange.newRole)}. La API rechazará la operación si es el último SUPER_ADMIN activo.`
              : `¿Estás seguro de que deseas cambiar el rol de este usuario a ${getRoleLabel(roleChange.newRole)}?`
            : ""
        }
        confirmText="Confirmar"
        type={demotingSuperAdmin ? "warning" : "info"}
      />

      <ConfirmModal
        isOpen={resetPermsConfirm}
        onClose={onCloseResetPerms}
        onConfirm={onConfirmResetPerms}
        title="Restaurar permisos por defecto"
        message="¿Querés restaurar los permisos del rol Administrador a los valores predeterminados?"
        confirmText="Restaurar"
        type="warning"
      />

      <ModalDialog
        isOpen={Boolean(superAdminGuard)}
        onClose={() => !isGuardSubmitting && onCloseSuperAdminGuard()}
        dismissible={!isGuardSubmitting}
        ariaLabelledBy={guardTitleId}
        ariaDescribedBy={guardDescId}
        className="w-full max-w-md"
      >
        {superAdminGuard && guardCopy && (
          <form
            onSubmit={handleGuardSubmit}
            className="modal-container relative p-6 w-full space-y-4"
            noValidate
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <FiAlertTriangle
                  className="mt-0.5 size-5 shrink-0 text-(--t-bad)"
                  aria-hidden="true"
                />
                <h2
                  id={guardTitleId}
                  className="text-[18px] font-semibold tracking-[-0.015em] text-(--t-text)"
                >
                  {guardCopy.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseSuperAdminGuard}
                disabled={isGuardSubmitting}
                className="t-ibtn"
                aria-label="Cerrar confirmación"
              >
                <FiX className="size-4" />
              </button>
            </div>

            <p
              id={guardDescId}
              className="text-[13px] leading-relaxed text-(--t-muted)"
            >
              {guardCopy.lead}{" "}
              <strong className="font-semibold text-(--t-text)">
                SUPER_ADMIN
              </strong>{" "}
              {guardCopy.tail}
            </p>

            <div>
              <label htmlFor={guardInputId} className="t-field-label">
                <span>
                  Escribí{" "}
                  <span className="font-mono text-(--t-bad)">
                    {superAdminGuard.target.email}
                  </span>{" "}
                  para confirmar
                </span>
              </label>
              <input
                id={guardInputId}
                type="email"
                autoComplete="off"
                placeholder="Escribí el email para confirmar"
                value={guardInput}
                onChange={(e) => setGuardInput(e.target.value)}
                disabled={isGuardSubmitting}
                className="t-input w-full"
              />
            </div>

            <div className="t-modal-footer">
              <button
                type="button"
                onClick={onCloseSuperAdminGuard}
                disabled={isGuardSubmitting}
                className="t-btn"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isGuardSubmitting || !emailMatches}
                className={`disabled:opacity-50 disabled:cursor-not-allowed ${
                  superAdminGuard.kind === "delete"
                    ? "t-btn-danger"
                    : "t-btn-primary"
                }`}
              >
                {isGuardSubmitting ? "Procesando…" : guardCopy.cta}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </>
  );
}
