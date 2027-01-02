"use client";

import { useCallback, useState } from "react";
import { useSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { useToast } from "@/shared/ui/toast-provider";
import { apiClient, apiPost } from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { PasswordFormData, ProfileFormData } from "../profile.types";

interface UseProfileReturn {
  user: ReturnType<typeof useSession>["user"];
  formData: ProfileFormData;
  passwordData: PasswordFormData;
  showPasswordForm: boolean;
  passwordChangeRequested: boolean;

  isSubmitting: boolean;
  isChangingPassword: boolean;

  notifications: ReturnType<typeof useToast>["notifications"];
  removeNotification: ReturnType<typeof useToast>["removeNotification"];

  updateFormData: (data: Partial<ProfileFormData>) => void;
  updatePasswordData: (data: Partial<PasswordFormData>) => void;
  togglePasswordForm: () => void;
  handleProfileUpdate: (e: React.FormEvent) => Promise<void>;
  handlePasswordChange: (e: React.FormEvent) => Promise<void>;
}

export function useProfile(): UseProfileReturn {
  const { user, refreshUser } = useSession();
  const {
    notifications,
    showError,
    showSuccess,
    showInfo,
    removeNotification,
  } = useToast();

  const [formDataOverride, setFormDataOverride] =
    useState<ProfileFormData | null>(null);
  const [passwordData, setPasswordData] = useState<PasswordFormData>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    verificationCode: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordChangeRequested, setPasswordChangeRequested] = useState(false);

  const formData = formDataOverride ?? {
    name: user?.name || "",
    email: user?.email || "",
  };

  const updateFormData = useCallback(
    (data: Partial<ProfileFormData>) => {
      setFormDataOverride((prev) => ({
        ...(prev ?? { name: user?.name || "", email: user?.email || "" }),
        ...data,
      }));
    },
    [user],
  );

  const updatePasswordData = useCallback((data: Partial<PasswordFormData>) => {
    setPasswordData((prev) => ({ ...prev, ...data }));
  }, []);

  const togglePasswordForm = useCallback(() => {
    setShowPasswordForm((prev) => {
      if (prev) {
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
          verificationCode: "",
        });
        setPasswordChangeRequested(false);
      }
      return !prev;
    });
  }, []);

  const handleProfileUpdate = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSubmitting(true);

      try {
        await apiClient(API_CONFIG.ENDPOINTS.AUTH.PROFILE, {
          method: "PATCH",
          body: { name: formData.name || null },
        });
        await refreshUser();
        setFormDataOverride(null);
        showSuccess("Perfil actualizado");
      } catch (err) {
        showError("Error", getErrorMessage(err, "Error al actualizar perfil"));
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData.name, refreshUser, showSuccess, showError],
  );

  const handlePasswordChange = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      setIsChangingPassword(true);

      try {
        if (!passwordChangeRequested) {
          if (!passwordData.currentPassword) {
            showError("Error", "Ingresá tu contraseña actual");
            return;
          }
          if (passwordData.newPassword !== passwordData.confirmPassword) {
            showError("Error", "Las contraseñas no coinciden");
            return;
          }

          await apiPost(API_CONFIG.ENDPOINTS.AUTH.PASSWORD_CHANGE);
          setPasswordChangeRequested(true);
          showInfo("Código enviado a tu correo");
          return;
        }

        if (!/^\d{6}$/.test(passwordData.verificationCode)) {
          showError("Error", "El código debe tener seis dígitos");
          return;
        }

        await apiPost(API_CONFIG.ENDPOINTS.AUTH.PASSWORD_CHANGE_CONFIRM, {
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
          code: passwordData.verificationCode,
        });
        showSuccess("Contraseña actualizada");
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
          verificationCode: "",
        });
        setPasswordChangeRequested(false);
        setShowPasswordForm(false);
      } catch (err) {
        showError("Error", getErrorMessage(err, "Error al cambiar contraseña"));
      } finally {
        setIsChangingPassword(false);
      }
    },
    [passwordChangeRequested, passwordData, showError, showInfo, showSuccess],
  );

  return {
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
  };
}
