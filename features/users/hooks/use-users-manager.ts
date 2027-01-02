"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { UserFormValues } from "@/features/users/components/user-form-modal";
import type { SuperAdminGuardAction } from "@/features/users/components/users-confirm-modals";
import type { RoleFilter } from "@/features/users/components/users-list-view";
import { useRolePermissions } from "@/features/users/hooks/use-role-permissions";
import { useUsers } from "@/features/users/hooks/use-users";
import type { User, UserRole } from "@/features/users/users.types";
import type {
  PermissionModuleId,
  RolePresetId,
} from "@/features/users/users-permissions";
import { useSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { useToast } from "@/shared/ui/toast-provider";
import { apiClient } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";

export type UsersTab = "users" | "roles";

export interface UsersCounts {
  ALL: number;
  SUPER_ADMIN: number;
  ADMIN: number;
}

export function useUsersManager(options: {
  initialTab: UsersTab;
  initialSearch: string;
  syncUrl: boolean;
}) {
  const router = useRouter();
  const { user: currentUser } = useSession();
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  const { users, loading, error, refetch, createUser, updateUser, deleteUser } =
    useUsers({ enabled: isSuperAdmin });
  const {
    adminPermissions,
    setModulePermission,
    applyPreset,
    resetPermissions,
  } = useRolePermissions();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<UsersTab>(options.initialTab);
  const [searchTerm, setSearchTerm] = useState(options.initialSearch);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [roleChange, setRoleChange] = useState<{
    userId: string;
    newRole: UserRole;
  } | null>(null);
  const [resetPermsConfirm, setResetPermsConfirm] = useState(false);
  const [superAdminGuard, setSuperAdminGuard] =
    useState<SuperAdminGuardAction | null>(null);
  const [isGuardSubmitting, setIsGuardSubmitting] = useState(false);

  useUrlQuerySync(
    options.syncUrl ? { tab: activeTab, q: searchTerm } : {},
    options.syncUrl ? { tab: "users", q: "" } : {},
  );

  useEffect(() => {
    if (currentUser?.role !== "SUPER_ADMIN") router.push("/dashboard");
  }, [currentUser, router]);

  const isOtherSuperAdmin = (target: User | null | undefined): boolean =>
    Boolean(
      target && target.role === "SUPER_ADMIN" && target.id !== currentUser?.id,
    );

  const counts = useMemo<UsersCounts>(() => {
    const list = users ?? [];
    return {
      ALL: list.length,
      SUPER_ADMIN: list.filter((u) => u.role === "SUPER_ADMIN").length,
      ADMIN: list.filter((u) => u.role === "ADMIN").length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return (users ?? []).filter((user) => {
      const matchesSearch =
        user.name?.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (roleFilter !== "ALL" && user.role !== roleFilter) return false;
      return true;
    });
  }, [users, searchTerm, roleFilter]);

  const openModal = (user?: User) => {
    setEditingUser(user ?? null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
  };

  const handleFormSubmit = async (values: UserFormValues) => {
    const trimmedName = values.name.trim();
    if (editingUser) {
      const payload: { name: string; password?: string } = {
        name: trimmedName,
      };
      if (values.password) payload.password = values.password;

      if (isOtherSuperAdmin(editingUser)) {
        setSuperAdminGuard({ kind: "edit", target: editingUser, payload });
        return;
      }

      setIsSubmitting(true);
      try {
        await updateUser(editingUser.id, payload);
        await refetch();
        closeModal();
        toast.showSuccess("Éxito", "Usuario actualizado correctamente");
      } catch (err: unknown) {
        toast.showError(
          "Error",
          getErrorMessage(err, "Error al guardar usuario"),
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      await createUser({
        name: trimmedName,
        email: values.email.trim(),
        password: values.password,
        role: values.role,
      });
      await refetch();
      closeModal();
      toast.showSuccess("Éxito", "Usuario creado correctamente");
    } catch (err: unknown) {
      toast.showError(
        "Error",
        getErrorMessage(err, "Error al guardar usuario"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmSuperAdminGuard = async () => {
    if (!superAdminGuard || isGuardSubmitting) return;
    setIsGuardSubmitting(true);
    try {
      if (superAdminGuard.kind === "delete") {
        await deleteUser(superAdminGuard.target.id);
        await refetch();
        setSuperAdminGuard(null);
        toast.showSuccess(
          "Éxito",
          "Super administrador eliminado correctamente",
        );
      } else if (superAdminGuard.kind === "role") {
        await apiClient(
          `${API_CONFIG.ENDPOINTS.USERS}/${superAdminGuard.target.id}`,
          { method: "PATCH", body: { role: superAdminGuard.newRole } },
        );
        await refetch();
        setSuperAdminGuard(null);
        toast.showSuccess("Éxito", "Rol actualizado correctamente");
      } else {
        await updateUser(superAdminGuard.target.id, superAdminGuard.payload);
        await refetch();
        setSuperAdminGuard(null);
        closeModal();
        toast.showSuccess(
          "Éxito",
          "Super administrador actualizado correctamente",
        );
      }
    } catch (err: unknown) {
      const fallback =
        superAdminGuard.kind === "delete"
          ? "Error al eliminar usuario"
          : superAdminGuard.kind === "role"
            ? "Error al actualizar rol"
            : "Error al guardar usuario";
      toast.showError("Error", getErrorMessage(err, fallback));
    } finally {
      setIsGuardSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteUser(id);
      setDeleteConfirm(null);
      await refetch();
      toast.showSuccess("Éxito", "Usuario eliminado correctamente");
    } catch (err: unknown) {
      toast.showError(
        "Error",
        getErrorMessage(err, "Error al eliminar usuario"),
      );
    }
  };

  const handleRoleChange = async () => {
    if (!roleChange) return;
    try {
      await apiClient(`${API_CONFIG.ENDPOINTS.USERS}/${roleChange.userId}`, {
        method: "PATCH",
        body: { role: roleChange.newRole },
      });
      await refetch();
      setRoleChange(null);
      toast.showSuccess("Éxito", "Rol actualizado correctamente");
    } catch (err: unknown) {
      toast.showError("Error", getErrorMessage(err, "Error al actualizar rol"));
    }
  };

  const handleApplyPreset = async (presetId: RolePresetId, label: string) => {
    try {
      await applyPreset(presetId);
      toast.showSuccess(`Perfil "${label}" aplicado`);
    } catch (err: unknown) {
      toast.showError(
        "Error",
        getErrorMessage(err, "No se pudo aplicar el perfil de permisos"),
      );
    }
  };

  const handleToggleModule = async (
    moduleId: PermissionModuleId,
    allowed: boolean,
  ) => {
    try {
      await setModulePermission(moduleId, allowed);
      toast.showSuccess("Permisos actualizados");
    } catch (err: unknown) {
      toast.showError(
        "Error",
        getErrorMessage(err, "No se pudo actualizar el permiso"),
      );
    }
  };

  const handleResetPermissions = async () => {
    setResetPermsConfirm(false);
    try {
      await resetPermissions();
      toast.showSuccess("Permisos restaurados");
    } catch (err: unknown) {
      toast.showError(
        "Error",
        getErrorMessage(err, "No se pudieron restaurar los permisos"),
      );
    }
  };

  const requestDelete = (target: User) => {
    if (isOtherSuperAdmin(target)) {
      setSuperAdminGuard({ kind: "delete", target });
    } else {
      setDeleteConfirm(target.id);
    }
  };

  const requestRoleChange = (target: User, newRole: UserRole) => {
    if (isOtherSuperAdmin(target)) {
      setSuperAdminGuard({ kind: "role", target, newRole });
    } else {
      setRoleChange({ userId: target.id, newRole });
    }
  };

  const deleteTarget = deleteConfirm
    ? (users ?? []).find((u) => u.id === deleteConfirm)
    : undefined;
  const roleChangeTarget = roleChange
    ? (users ?? []).find((u) => u.id === roleChange.userId)
    : undefined;

  return {
    currentUser,
    isSuperAdmin,
    loading,
    error,
    refetch,
    toast,
    adminPermissions,
    activeTab,
    setActiveTab,
    searchTerm,
    setSearchTerm,
    roleFilter,
    setRoleFilter,
    counts,
    filteredUsers,
    showModal,
    editingUser,
    editingOtherSuperAdmin: isOtherSuperAdmin(editingUser),
    isSubmitting,
    openModal,
    closeModal,
    deleteConfirm,
    setDeleteConfirm,
    deletingSuperAdmin: deleteTarget?.role === "SUPER_ADMIN",
    roleChange,
    setRoleChange,
    demotingSuperAdmin:
      roleChangeTarget?.role === "SUPER_ADMIN" &&
      roleChange?.newRole !== "SUPER_ADMIN",
    resetPermsConfirm,
    setResetPermsConfirm,
    superAdminGuard,
    setSuperAdminGuard,
    isGuardSubmitting,
    handleFormSubmit,
    handleConfirmSuperAdminGuard,
    handleDelete,
    handleRoleChange,
    handleApplyPreset,
    handleToggleModule,
    handleResetPermissions,
    requestDelete,
    requestRoleChange,
  };
}
