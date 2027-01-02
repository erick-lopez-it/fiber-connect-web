"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiKeyRecord, AuthSession } from "@/features/auth/auth.types";
import { authService } from "@/features/auth/services/auth.service";
import { ActiveSessionsSection } from "@/features/profile/components/active-sessions-section";
import { ApiKeysSection } from "@/features/profile/components/api-keys-section";
import {
  ALLOWED_API_KEY_SCOPES,
  type ApiKeyScope,
  DEFAULT_API_KEY_SCOPES,
} from "@/features/profile/profile.constants";
import { useSession } from "@/shared/auth/session-context";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { getErrorMessage } from "@/shared/utils/error-handler";

export { ALLOWED_API_KEY_SCOPES, type ApiKeyScope };

export function SecuritySessionsPanel({
  onSuccess,
  onError,
}: {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const { user, isAuthenticated, clearLocalSession } = useSession();
  const isLive = isAuthenticated;
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [sessions, setSessions] = useState<AuthSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [keysError, setKeysError] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScope[]>([
    ...DEFAULT_API_KEY_SCOPES,
  ]);
  const [creatingKey, setCreatingKey] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [revokeSessionId, setRevokeSessionId] = useState<string | null>(null);
  const [logoutAllConfirm, setLogoutAllConfirm] = useState(false);
  const [revokeKeyId, setRevokeKeyId] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    if (!isLive) return;
    setLoadingSessions(true);
    setSessionsError(null);
    try {
      const list = await authService.getSessions();
      setSessions(Array.isArray(list) ? list : []);
    } catch (err) {
      setSessions([]);
      setSessionsError(
        getErrorMessage(err, "No se pudieron cargar las sesiones activas"),
      );
    } finally {
      setLoadingSessions(false);
    }
  }, [isLive]);

  const loadApiKeys = useCallback(async () => {
    if (!isLive || !isSuperAdmin) return;
    setLoadingKeys(true);
    setKeysError(null);
    try {
      const list = await authService.getApiKeys();
      setApiKeys(Array.isArray(list) ? list : []);
    } catch (err) {
      setApiKeys([]);
      setKeysError(getErrorMessage(err, "No se pudieron cargar las API keys"));
    } finally {
      setLoadingKeys(false);
    }
  }, [isLive, isSuperAdmin]);

  useEffect(() => {
    void loadSessions();
    void loadApiKeys();
  }, [loadSessions, loadApiKeys]);

  const handleRevokeSession = async (id: string) => {
    try {
      await authService.revokeSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      onSuccess("Sesión revocada");
    } catch (err) {
      onError(getErrorMessage(err, "No se pudo revocar la sesión"));
    }
  };

  const handleLogoutAll = async () => {
    try {
      await authService.logoutAll();
      onSuccess("Todas las sesiones fueron cerradas");
      clearLocalSession();
    } catch (err) {
      onError(getErrorMessage(err, "No se pudieron cerrar las sesiones"));
    }
  };

  const toggleScope = (scope: ApiKeyScope) => {
    setSelectedScopes((prev) => {
      if (scope === "*") {
        return prev.includes("*") ? [] : ["*"];
      }
      const withoutWildcard = prev.filter((s) => s !== "*");
      return withoutWildcard.includes(scope)
        ? withoutWildcard.filter((s) => s !== scope)
        : [...withoutWildcard, scope];
    });
  };

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newKeyName.trim();
    if (cleanName.length < 2) {
      onError("Ingresá un nombre de al menos 2 caracteres");
      return;
    }
    if (selectedScopes.length === 0) {
      onError("Seleccioná al menos un permiso");
      return;
    }
    setCreatingKey(true);
    try {
      const created = await authService.createApiKey({
        name: cleanName,
        scopes: selectedScopes,
      });
      setRevealedKey(created.plainTextKey);
      setNewKeyName("");
      setSelectedScopes([...DEFAULT_API_KEY_SCOPES]);
      setApiKeys((prev) => [created, ...prev]);
      onSuccess("API key creada correctamente");
    } catch (err) {
      onError(getErrorMessage(err, "No se pudo crear la API key"));
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeApiKey = async (id: string) => {
    try {
      await authService.revokeApiKey(id);
      setApiKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, isActive: false } : k)),
      );
      onSuccess("API key revocada");
    } catch (err) {
      onError(getErrorMessage(err, "No se pudo revocar la API key"));
    }
  };

  const handleCopyKey = async () => {
    if (!revealedKey) return;
    try {
      await navigator.clipboard.writeText(revealedKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      onError("No se pudo copiar al portapapeles");
    }
  };

  if (!isLive) {
    return null;
  }

  return (
    <div
      className={
        isSuperAdmin
          ? "grid grid-cols-1 gap-3 @3xl:grid-cols-12 items-start"
          : "space-y-3"
      }
    >
      <div className={isSuperAdmin ? "min-w-0 @3xl:col-span-5" : "min-w-0"}>
        <ActiveSessionsSection
          sessions={sessions}
          loading={loadingSessions}
          error={sessionsError}
          onRetry={() => void loadSessions()}
          onRevokeSession={setRevokeSessionId}
          onLogoutAll={() => setLogoutAllConfirm(true)}
        />
      </div>

      {isSuperAdmin && (
        <div className="min-w-0 @3xl:col-span-7">
          <ApiKeysSection
            apiKeys={apiKeys}
            loading={loadingKeys}
            error={keysError}
            newKeyName={newKeyName}
            selectedScopes={selectedScopes}
            creatingKey={creatingKey}
            revealedKey={revealedKey}
            copiedKey={copiedKey}
            onRetry={() => void loadApiKeys()}
            onNewKeyNameChange={setNewKeyName}
            onSelectScopes={setSelectedScopes}
            onToggleScope={toggleScope}
            onCreateApiKey={handleCreateApiKey}
            onCopyKey={() => void handleCopyKey()}
            onRevokeKey={setRevokeKeyId}
          />
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(revokeSessionId)}
        onClose={() => setRevokeSessionId(null)}
        onConfirm={() => {
          const targetId = revokeSessionId;
          setRevokeSessionId(null);
          if (targetId) void handleRevokeSession(targetId);
        }}
        title="Revocar sesión"
        message="¿Querés cerrar esta sesión activa? El dispositivo tendrá que volver a iniciar sesión."
        confirmText="Revocar"
        type="danger"
      />

      <ConfirmModal
        isOpen={logoutAllConfirm}
        onClose={() => setLogoutAllConfirm(false)}
        onConfirm={() => {
          setLogoutAllConfirm(false);
          void handleLogoutAll();
        }}
        title="Cerrar todas las sesiones"
        message="¿Querés cerrar todas las sesiones activas en todos los dispositivos, incluyendo este?"
        confirmText="Cerrar todas"
        type="danger"
      />

      <ConfirmModal
        isOpen={Boolean(revokeKeyId)}
        onClose={() => setRevokeKeyId(null)}
        onConfirm={() => {
          const targetId = revokeKeyId;
          setRevokeKeyId(null);
          if (targetId) void handleRevokeApiKey(targetId);
        }}
        title="Revocar API key"
        message="¿Querés revocar esta API key? Las integraciones que la utilicen dejarán de funcionar de inmediato."
        confirmText="Revocar"
        type="danger"
      />
    </div>
  );
}
