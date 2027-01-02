"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useRef } from "react";
import { FiPlus } from "react-icons/fi";
import { RolePermissionsMatrix } from "@/features/users/components/role-permissions-matrix";
import { UserFormModal } from "@/features/users/components/user-form-modal";
import { UsersConfirmModals } from "@/features/users/components/users-confirm-modals";
import { UsersListView } from "@/features/users/components/users-list-view";
import {
  type UsersCounts,
  type UsersTab,
  useUsersManager,
} from "@/features/users/hooks/use-users-manager";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";

interface UsersWorkspaceProps {
  initialTab: UsersTab;
  initialSearch: string;
  syncUrl: boolean;
  embedded?: boolean;
  renderHeader: (counts: UsersCounts) => ReactNode;
}

function UsersWorkspace({
  initialTab,
  initialSearch,
  syncUrl,
  embedded = false,
  renderHeader,
}: UsersWorkspaceProps) {
  const state = useUsersManager({ initialTab, initialSearch, syncUrl });
  const containerRef = useRef<HTMLDivElement>(null);

  useDashboardEntrance(containerRef, [state.loading, state.activeTab]);

  if (state.loading) return <DashboardPageSkeleton />;
  if (!state.isSuperAdmin) return null;

  if (state.error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar los usuarios"
        description={state.error}
        onRetry={() => void state.refetch()}
      />
    );
  }

  return (
    <div ref={containerRef} className="space-y-3 min-w-0">
      {embedded ? (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">{renderHeader(state.counts)}</div>
          <button
            type="button"
            onClick={() => state.openModal()}
            className="t-btn-primary shrink-0"
          >
            <FiPlus className="size-4 shrink-0" />
            <span>Nuevo usuario</span>
          </button>
        </div>
      ) : (
        <>
          <header className="fc-phead">
            <div className="fc-phead-text">{renderHeader(state.counts)}</div>
            <div className="fc-phead-actions">
              <button
                type="button"
                onClick={() => state.openModal()}
                className="t-btn-primary"
              >
                <FiPlus className="size-4 shrink-0" />
                <span>Nuevo usuario</span>
              </button>
            </div>
          </header>

          <section className="t-card rounded-[22px] p-4 md:p-5 min-w-0">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4 lg:divide-x lg:divide-(--t-line)">
              {[
                { label: "Usuarios totales", value: state.counts.ALL },
                { label: "Super Admin", value: state.counts.SUPER_ADMIN },
                { label: "Administradores", value: state.counts.ADMIN },
                { label: "Roles configurados", value: 2 },
              ].map((kpi) => (
                <div key={kpi.label} className="min-w-0 lg:px-5 first:lg:pl-0">
                  <dt className="flex items-center gap-2 text-[12.5px] font-medium text-(--t-muted)">
                    <span className="t-tick t-tick-muted" aria-hidden="true" />
                    {kpi.label}
                  </dt>
                  <dd className="mt-1.5 text-[26px] font-semibold tracking-[-0.02em] leading-none text-(--t-text) tabular-nums">
                    {kpi.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}

      <DashboardTabs
        activeId={state.activeTab}
        onChange={state.setActiveTab}
        ariaLabel="Secciones de usuarios y roles"
        tabs={[
          { id: "users", label: "Equipo", badge: state.counts.ALL },
          { id: "roles", label: "Roles y permisos", badge: 2 },
        ]}
      />

      {state.activeTab === "roles" ? (
        <RolePermissionsMatrix
          superAdminCount={state.counts.SUPER_ADMIN}
          adminCount={state.counts.ADMIN}
          adminPermissions={state.adminPermissions}
          onApplyPreset={(id, label) => void state.handleApplyPreset(id, label)}
          onToggleModule={(id, allowed) =>
            void state.handleToggleModule(id, allowed)
          }
          onRequestReset={() => state.setResetPermsConfirm(true)}
        />
      ) : (
        <UsersListView
          users={state.filteredUsers}
          counts={state.counts}
          searchTerm={state.searchTerm}
          roleFilter={state.roleFilter}
          currentUserId={state.currentUser?.id}
          onSearchChange={state.setSearchTerm}
          onRoleFilterChange={state.setRoleFilter}
          onEdit={state.openModal}
          onRequestDelete={state.requestDelete}
          onRequestRoleChange={state.requestRoleChange}
        />
      )}

      <UserFormModal
        isOpen={state.showModal}
        suspended={Boolean(state.superAdminGuard)}
        editingUser={state.editingUser}
        editingOtherSuperAdmin={state.editingOtherSuperAdmin}
        isSubmitting={state.isSubmitting}
        onClose={state.closeModal}
        onSubmit={state.handleFormSubmit}
      />

      <UsersConfirmModals
        deleteConfirmId={state.deleteConfirm}
        deletingSuperAdmin={state.deletingSuperAdmin}
        onCloseDelete={() => state.setDeleteConfirm(null)}
        onConfirmDelete={(id) => void state.handleDelete(id)}
        roleChange={state.roleChange}
        demotingSuperAdmin={state.demotingSuperAdmin}
        onCloseRoleChange={() => state.setRoleChange(null)}
        onConfirmRoleChange={() => void state.handleRoleChange()}
        resetPermsConfirm={state.resetPermsConfirm}
        onCloseResetPerms={() => state.setResetPermsConfirm(false)}
        onConfirmResetPerms={() => void state.handleResetPermissions()}
        superAdminGuard={state.superAdminGuard}
        isGuardSubmitting={state.isGuardSubmitting}
        onCloseSuperAdminGuard={() => state.setSuperAdminGuard(null)}
        onConfirmSuperAdminGuard={state.handleConfirmSuperAdminGuard}
      />

      <ToastContainer
        notifications={state.toast.notifications}
        onClose={state.toast.removeNotification}
      />
    </div>
  );
}

export function UsersContent() {
  return (
    <UsersWorkspace
      initialTab="users"
      initialSearch=""
      syncUrl={false}
      embedded={true}
      renderHeader={(counts) => (
        <div>
          <h2 className="text-[18px] font-semibold text-(--t-text)">
            Equipo y permisos
          </h2>
          <p className="text-[13px] text-(--t-muted) mt-0.5">
            {counts.ALL} {counts.ALL === 1 ? "usuario" : "usuarios"} ·{" "}
            {counts.SUPER_ADMIN} super admin
          </p>
        </div>
      )}
    />
  );
}

function UsersManagerPage() {
  const searchParams = useSearchParams();
  const initialTab: UsersTab =
    searchParams.get("tab") === "roles" ? "roles" : "users";
  const initialSearch = searchParams.get("q") ?? "";

  return (
    <UsersWorkspace
      initialTab={initialTab}
      initialSearch={initialSearch}
      syncUrl={true}
      renderHeader={(counts) => (
        <>
          <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)">
            Usuarios y roles
          </h1>
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            Administrá las cuentas del equipo y los permisos por módulo ·{" "}
            {counts.ALL} {counts.ALL === 1 ? "usuario" : "usuarios"} ·{" "}
            {counts.SUPER_ADMIN} super admin
          </p>
        </>
      )}
    />
  );
}

export default function UsersManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <UsersManagerPage />
    </Suspense>
  );
}
