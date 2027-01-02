"use client";

import { FiCheck, FiCopy, FiKey, FiPlus, FiTrash2 } from "react-icons/fi";
import type { ApiKeyRecord } from "@/features/auth/auth.types";
import {
  API_KEY_SCOPE_GROUPS,
  type ApiKeyScope,
  formatApiKeyScopeLabel,
  READ_ONLY_API_KEY_SCOPES,
} from "@/features/profile/profile.constants";

interface ApiKeysSectionProps {
  apiKeys: ApiKeyRecord[];
  loading: boolean;
  error: string | null;
  newKeyName: string;
  selectedScopes: ApiKeyScope[];
  creatingKey: boolean;
  revealedKey: string | null;
  copiedKey: boolean;
  onRetry: () => void;
  onNewKeyNameChange: (value: string) => void;
  onSelectScopes: (scopes: ApiKeyScope[]) => void;
  onToggleScope: (scope: ApiKeyScope) => void;
  onCreateApiKey: (e: React.FormEvent) => void;
  onCopyKey: () => void;
  onRevokeKey: (keyId: string) => void;
}

export function ApiKeysSection({
  apiKeys,
  loading,
  error,
  newKeyName,
  selectedScopes,
  creatingKey,
  revealedKey,
  copiedKey,
  onRetry,
  onNewKeyNameChange,
  onSelectScopes,
  onToggleScope,
  onCreateApiKey,
  onCopyKey,
  onRevokeKey,
}: ApiKeysSectionProps) {
  const hasWildcard = selectedScopes.includes("*");
  const isReadOnlyPreset =
    !hasWildcard &&
    selectedScopes.length === READ_ONLY_API_KEY_SCOPES.length &&
    READ_ONLY_API_KEY_SCOPES.every((scope) => selectedScopes.includes(scope));

  const statusLabel = hasWildcard
    ? "Acceso total"
    : selectedScopes.length > 0
      ? `${selectedScopes.length} ${selectedScopes.length === 1 ? "seleccionado" : "seleccionados"}`
      : "Sin permisos";

  const activeKeysCount = apiKeys.filter((k) => k.isActive).length;

  return (
    <section
      data-card
      className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-4"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiKey className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Claves de API
              </h2>
              {!loading && !error && (
                <span className="t-badge tabular-nums shrink-0">
                  {activeKeysCount}
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-(--t-muted)">
              Acceso programático para integraciones externas
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={onCreateApiKey} className="space-y-3.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1 min-w-0">
            <label htmlFor="api-key-name" className="t-field-label">
              Nombre de la clave
            </label>
            <input
              id="api-key-name"
              type="text"
              value={newKeyName}
              onChange={(e) => onNewKeyNameChange(e.target.value)}
              placeholder="Ej. Integración ERP"
              className="t-input w-full"
            />
          </div>
          <button
            type="submit"
            disabled={creatingKey || selectedScopes.length === 0}
            className="t-btn-primary h-[42px] px-4 text-[13px] shrink-0"
          >
            <FiPlus className="size-4" aria-hidden="true" />
            {creatingKey ? "Creando…" : "Crear clave"}
          </button>
        </div>

        <div className="rounded-[16px] bg-(--t-card-2) p-3.5 md:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-(--t-text)">
                Permisos
              </span>
              <span
                className={`t-pill h-5 px-2 text-[11px] ${
                  hasWildcard ? "t-pill-good" : "t-pill-neutral"
                }`}
              >
                {statusLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={isReadOnlyPreset}
                onClick={() => onSelectScopes([...READ_ONLY_API_KEY_SCOPES])}
                className={`t-chip h-7 px-2.5 text-[11.5px] ${
                  isReadOnlyPreset ? "t-chip-active" : ""
                }`}
              >
                Solo lectura
              </button>
              <button
                type="button"
                aria-pressed={hasWildcard}
                onClick={() => onSelectScopes(["*"])}
                className={`t-chip h-7 px-2.5 text-[11.5px] ${
                  hasWildcard ? "t-chip-active" : ""
                }`}
              >
                Acceso total
              </button>
              <button
                type="button"
                disabled={selectedScopes.length === 0}
                onClick={() => onSelectScopes([])}
                className="t-btn-ghost h-7 px-2.5 text-[11.5px]"
              >
                Limpiar
              </button>
            </div>
          </div>

          {hasWildcard && (
            <p className="rounded-[12px] bg-(--t-card) px-3 py-2 text-[12px] text-(--t-muted)">
              Esta clave tendrá acceso completo a todos los módulos.
            </p>
          )}

          <fieldset
            aria-label="Permisos de la clave de API"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2 border-0 p-0 m-0"
          >
            {API_KEY_SCOPE_GROUPS.map((group) => {
              const readSelected =
                Boolean(group.read) &&
                selectedScopes.includes(group.read as ApiKeyScope);
              const writeSelected =
                Boolean(group.write) &&
                selectedScopes.includes(group.write as ApiKeyScope);

              return (
                <div
                  key={group.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-(--t-card) px-3 py-2 shadow-[inset_0_0_0_1px_var(--t-line)] min-w-0"
                >
                  <span className="text-[12.5px] font-medium text-(--t-text) truncate">
                    {group.label}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {group.read && (
                      <button
                        type="button"
                        aria-pressed={readSelected || hasWildcard}
                        aria-label={`${group.label}: lectura`}
                        onClick={() => onToggleScope(group.read as ApiKeyScope)}
                        className={`t-chip h-6.5 px-2 text-[11px] ${
                          readSelected
                            ? "t-chip-active"
                            : hasWildcard
                              ? "opacity-55"
                              : ""
                        }`}
                      >
                        Lectura
                      </button>
                    )}
                    {group.write && (
                      <button
                        type="button"
                        aria-pressed={writeSelected || hasWildcard}
                        aria-label={`${group.label}: escritura`}
                        onClick={() =>
                          onToggleScope(group.write as ApiKeyScope)
                        }
                        className={`t-chip h-6.5 px-2 text-[11px] ${
                          writeSelected
                            ? "t-chip-active"
                            : hasWildcard
                              ? "opacity-55"
                              : ""
                        }`}
                      >
                        Escritura
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </fieldset>
        </div>
      </form>

      {revealedKey && (
        <div className="rounded-[16px] border border-current/20 bg-(--t-good-soft) text-(--t-good) p-3.5 space-y-2">
          <p className="text-[12px] font-semibold">
            Copiá tu nueva clave ahora (no volverá a mostrarse):
          </p>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <code className="min-w-0 flex-1 truncate rounded-[10px] bg-(--t-card) text-(--t-text) px-2.5 py-1.5 text-[12px] font-mono">
              {revealedKey}
            </code>
            <button
              type="button"
              onClick={onCopyKey}
              className="t-btn-sm h-8 px-3 text-[12px] shrink-0"
            >
              {copiedKey ? (
                <FiCheck className="size-3.5" />
              ) : (
                <FiCopy className="size-3.5" />
              )}
              {copiedKey ? "Copiada" : "Copiar"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-[12.5px] text-(--t-muted)">Cargando claves…</p>
      ) : error ? (
        <div
          role="alert"
          className="rounded-[14px] border border-current/20 bg-(--t-bad-soft) px-4 py-3 text-[12.5px] text-(--t-bad) flex flex-wrap items-center justify-between gap-2"
        >
          <span className="min-w-0">{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="t-btn-ghost h-8 px-3 text-[12px]"
          >
            Reintentar
          </button>
        </div>
      ) : apiKeys.length === 0 ? (
        <p className="text-[12.5px] text-(--t-muted)">
          No hay claves de API registradas.
        </p>
      ) : (
        <div>
          {apiKeys.map((key) => (
            <div
              key={key.id}
              className="t-drow justify-between items-start text-[12.5px]"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  className={`t-tick mt-0.5 ${key.isActive ? "" : "t-tick-muted"}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="font-semibold text-(--t-text) flex flex-wrap items-center gap-2">
                    <span className="truncate">{key.name}</span>
                    <span
                      className={`t-pill text-[10.5px] h-5 px-2 shrink-0 ${
                        key.isActive ? "t-pill-good" : "t-pill-neutral"
                      }`}
                    >
                      {key.isActive ? "Activa" : "Revocada"}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-(--t-muted) font-mono mt-0.5">
                    {key.keyPrefix}…
                  </p>
                  {Array.isArray(key.scopes) && key.scopes.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {key.scopes.includes("*") ? (
                        <span className="t-pill t-pill-good h-5 px-2 text-[10.5px]">
                          Acceso total
                        </span>
                      ) : (
                        key.scopes.map((scope) => (
                          <span
                            key={scope}
                            className="t-pill t-pill-neutral h-5 px-2 text-[10.5px]"
                          >
                            {formatApiKeyScopeLabel(scope)}
                          </span>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
              {key.isActive && (
                <button
                  type="button"
                  onClick={() => onRevokeKey(key.id)}
                  className="t-btn-ghost h-8 px-2.5 text-[12px] text-(--t-bad) shrink-0"
                  aria-label={`Revocar ${key.name}`}
                >
                  <FiTrash2 className="size-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
