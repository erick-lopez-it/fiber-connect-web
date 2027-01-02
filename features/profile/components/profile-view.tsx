"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { FiLogOut, FiSliders } from "react-icons/fi";
import { getRoleLabel } from "@/shared/auth/roles";
import { useSession } from "@/shared/auth/session-context";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { getInitials } from "@/shared/utils/formatters";
import { useProfile } from "../hooks/use-profile";
import { useUserAvatar } from "../hooks/use-user-avatar";
import {
  type UserProfileMeta,
  useUserProfileMeta,
} from "../hooks/use-user-profile-meta";
import { ProfileAvatarCard } from "./profile-avatar-card";
import { ProfileDetailsForm } from "./profile-details-form";
import { ProfilePasswordSection } from "./profile-password-section";
import { SecuritySessionsPanel } from "./security-sessions-panel";

export function ProfileContent() {
  const router = useRouter();
  const { logout } = useSession();
  const {
    user,
    formData,
    passwordData,
    showPasswordForm,
    passwordChangeRequested,
    isSubmitting,
    isChangingPassword,
    notifications,
    removeNotification,
    updateFormData,
    updatePasswordData,
    togglePasswordForm,
    handleProfileUpdate,
    handlePasswordChange,
  } = useProfile();

  const { avatarUrl, setAvatarFromFile, removeAvatar } = useUserAvatar(
    user?.id,
  );
  const { meta, saveMeta } = useUserProfileMeta(user?.id);
  const { showSuccess, showError } = useToast();

  const [metaDraft, setMetaDraft] = useState<UserProfileMeta>({
    jobTitle: meta.jobTitle,
    phone: meta.phone,
  });
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  useDashboardEntrance(containerRef, [!user]);

  useEffect(() => {
    setMetaDraft({ jobTitle: meta.jobTitle, phone: meta.phone });
  }, [meta]);

  if (!user) {
    return <DashboardPageSkeleton />;
  }

  const displayName = user.name || user.email;
  const nameChanged = formData.name.trim() !== (user.name || "").trim();
  const isProfileDirty =
    nameChanged ||
    metaDraft.jobTitle.trim() !== meta.jobTitle.trim() ||
    metaDraft.phone.trim() !== meta.phone.trim();

  const processPhoto = async (file?: File) => {
    if (!file) return;
    try {
      await setAvatarFromFile(file);
      showSuccess("Foto de perfil actualizada");
    } catch (err) {
      showError("Error", getErrorMessage(err, "No se pudo subir la foto"));
    }
  };

  const handleDiscard = () => {
    updateFormData({ name: user.name || "" });
    setMetaDraft({ jobTitle: meta.jobTitle, phone: meta.phone });
  };

  const handleSaveAll = async (e: FormEvent) => {
    const cleanMeta: UserProfileMeta = {
      jobTitle: metaDraft.jobTitle.trim(),
      phone: metaDraft.phone.trim(),
    };
    const metaResult = await saveMeta(cleanMeta);
    if (!metaResult.ok) {
      showError("Error", metaResult.error ?? "No se pudo guardar el perfil");
    }
    if (nameChanged) {
      await handleProfileUpdate(e);
      return;
    }
    if (metaResult.ok) {
      showSuccess("Perfil actualizado");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/login");
    } catch {}
  };

  return (
    <div ref={containerRef} className="@container space-y-3">
      <ProfileAvatarCard
        displayName={displayName}
        initials={getInitials(user.name, user.email)}
        roleLabel={getRoleLabel(user.role)}
        jobTitle={meta.jobTitle}
        email={user.email}
        avatarUrl={avatarUrl}
        onCopySuccess={showSuccess}
        onCopyError={showError}
        onPhotoFile={processPhoto}
        onRequestRemoveAvatar={() => setConfirmRemoveAvatar(true)}
      />

      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-12 items-start">
        <div className="min-w-0 @2xl:col-span-7">
          <ProfileDetailsForm
            name={formData.name}
            metaDraft={metaDraft}
            isDirty={isProfileDirty}
            isSubmitting={isSubmitting}
            onNameChange={(name) => updateFormData({ name })}
            onJobTitleChange={(jobTitle) =>
              setMetaDraft((prev) => ({ ...prev, jobTitle }))
            }
            onPhoneChange={(phone) =>
              setMetaDraft((prev) => ({ ...prev, phone }))
            }
            onDiscard={handleDiscard}
            onValidSubmit={handleSaveAll}
          />
        </div>

        <div className="min-w-0 @2xl:col-span-5">
          <ProfilePasswordSection
            email={user.email}
            passwordData={passwordData}
            showPasswordForm={showPasswordForm}
            passwordChangeRequested={passwordChangeRequested}
            isChangingPassword={isChangingPassword}
            onTogglePasswordForm={togglePasswordForm}
            onUpdatePasswordData={updatePasswordData}
            onValidSubmit={handlePasswordChange}
          />
        </div>
      </div>

      <SecuritySessionsPanel onSuccess={showSuccess} onError={showError} />

      <div
        data-card
        className="t-card rounded-[22px] px-4 py-3.5 md:px-5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-(--t-text)">
            Sesión en este dispositivo
          </p>
          <p className="text-[12px] text-(--t-muted)">
            Finalizá tu sesión actual de forma segura en este navegador
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="t-btn-danger shrink-0"
        >
          <FiLogOut className="size-4" />
          Cerrar sesión
        </button>
      </div>

      <ConfirmModal
        isOpen={confirmRemoveAvatar}
        onClose={() => setConfirmRemoveAvatar(false)}
        onConfirm={() => {
          setConfirmRemoveAvatar(false);
          const result = removeAvatar();
          if (result.remotePersisted) {
            showError(
              "No se pudo quitar la foto",
              result.message ??
                "La foto está sincronizada en el servidor y no se puede eliminar desde aquí. Podés reemplazarla subiendo una nueva.",
            );
            return;
          }
          if (result.removed) showSuccess("Foto de perfil eliminada");
        }}
        title="Quitar foto de perfil"
        message="¿Querés eliminar tu foto de perfil actual?"
        confirmText="Quitar"
        type="danger"
      />

      <ToastContainer
        notifications={notifications}
        onClose={removeNotification}
      />
    </div>
  );
}

export function ProfileView({ embedded = false }: { embedded?: boolean }) {
  if (embedded) return <ProfileContent />;

  return (
    <div className="space-y-3">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Mi perfil"
            className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            Identidad, datos personales, contraseña, sesiones activas y claves
            de API
          </p>
        </div>

        <div className="fc-phead-actions">
          <Link href="/dashboard/settings" className="t-btn">
            <FiSliders className="size-4 shrink-0" />
            <span>Ir a Configuración</span>
          </Link>
        </div>
      </header>

      <ProfileContent />
    </div>
  );
}
