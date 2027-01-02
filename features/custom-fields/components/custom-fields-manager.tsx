"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { FiPlus, FiRefreshCw, FiSearch, FiSliders, FiX } from "react-icons/fi";
import { useSession } from "@/shared/auth/session-context";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import {
  DashboardPageSkeleton,
  DashboardSectionSkeleton,
} from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import {
  CUSTOM_FIELD_ENTITIES,
  type CustomFieldCreatePayload,
  type CustomFieldDefinition,
  type CustomFieldEntity,
} from "../custom-fields.types";
import { useCustomFields } from "../hooks/use-custom-fields";
import CustomFieldFormModal from "./custom-field-form-modal";
import CustomFieldsTable from "./custom-fields-table";

type RuleFilter = "all" | "required" | "public";

const RULE_FILTER_OPTIONS: ReadonlyArray<{ id: RuleFilter; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "required", label: "Obligatorios" },
  { id: "public", label: "Públicos" },
];

function CustomFieldsManagerInner() {
  const router = useRouter();
  const { user } = useSession();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const toast = useToast();
  const containerRef = useRef<HTMLDivElement>(null);

  const [activeEntity, setActiveEntity] =
    useState<CustomFieldEntity>("CUSTOMER");
  const [searchQuery, setSearchQuery] = useState("");
  const [ruleFilter, setRuleFilter] = useState<RuleFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingField, setEditingField] =
    useState<CustomFieldDefinition | null>(null);
  const [deletingField, setDeletingField] =
    useState<CustomFieldDefinition | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user && user.role !== "SUPER_ADMIN") router.replace("/dashboard");
  }, [user, router]);

  const {
    definitions,
    loading,
    error,
    refetch,
    createField,
    updateField,
    deleteField,
  } = useCustomFields(activeEntity, { enabled: isSuperAdmin });

  useDashboardEntrance(containerRef, [loading, activeEntity]);

  const stats = useMemo(() => {
    let required = 0;
    let publicCount = 0;
    let enumCount = 0;
    const types = new Set<string>();
    for (const def of definitions) {
      if (def.required) required += 1;
      if (def.isPublic) publicCount += 1;
      if (def.type === "enum") enumCount += 1;
      types.add(def.type);
    }
    return {
      total: definitions.length,
      required,
      publicCount,
      enumCount,
      distinctTypes: types.size,
    };
  }, [definitions]);

  const filteredDefinitions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return definitions.filter((def) => {
      if (ruleFilter === "required" && !def.required) return false;
      if (ruleFilter === "public" && !def.isPublic) return false;
      if (!query) return true;
      return (
        def.label.toLowerCase().includes(query) ||
        def.key.toLowerCase().includes(query) ||
        (def.description?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [definitions, ruleFilter, searchQuery]);

  if (!isSuperAdmin) return null;

  const activeEntityMeta =
    CUSTOM_FIELD_ENTITIES.find((e) => e.id === activeEntity) ??
    CUSTOM_FIELD_ENTITIES[0];

  const hasActiveFilters =
    searchQuery.trim().length > 0 || ruleFilter !== "all";

  const handleEntityChange = (nextEntity: CustomFieldEntity) => {
    setActiveEntity(nextEntity);
    setSearchQuery("");
    setRuleFilter("all");
  };

  const openCreateModal = () => {
    setEditingField(null);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: CustomFieldCreatePayload) => {
    if (editingField) {
      await updateField(editingField.id, payload);
      toast.showSuccess("Campo actualizado", payload.label);
    } else {
      await createField(payload);
      toast.showSuccess("Campo creado", payload.label);
    }
    setModalOpen(false);
    setEditingField(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingField) return;
    setDeleting(true);
    try {
      await deleteField(deletingField.id);
      toast.showSuccess("Campo eliminado", deletingField.label);
      setDeletingField(null);
    } catch (err) {
      toast.showError(
        "Error al eliminar",
        getErrorMessage(err, "No se pudo eliminar el campo"),
      );
    } finally {
      setDeleting(false);
    }
  };

  const kpis = [
    {
      label: "Campos definidos",
      value: stats.total,
      caption: `Entidad ${activeEntityMeta.label}`,
      tickClass: stats.total > 0 ? "t-tick" : "t-tick t-tick-muted",
    },
    {
      label: "Obligatorios",
      value: stats.required,
      caption:
        stats.required === 0 ? "Todos son opcionales" : "Validados al guardar",
      tickClass:
        stats.required > 0 ? "t-tick t-tick-ink" : "t-tick t-tick-muted",
    },
    {
      label: "Visibles al público",
      value: stats.publicCount,
      caption:
        stats.publicCount === 0
          ? "Solo uso interno"
          : "Expuestos en formularios",
      tickClass:
        stats.publicCount > 0 ? "t-tick t-tick-ink" : "t-tick t-tick-muted",
    },
    {
      label: "Tipos en uso",
      value: stats.distinctTypes,
      caption:
        stats.enumCount === 1
          ? "1 lista desplegable"
          : `${stats.enumCount} listas desplegables`,
      tickClass:
        stats.distinctTypes > 0 ? "t-tick t-tick-ink" : "t-tick t-tick-muted",
    },
  ];

  return (
    <div ref={containerRef} className="space-y-3 min-w-0">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)">
            Campos personalizados
          </h1>
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            Definí atributos adicionales por entidad sin modificar el esquema
            base.
          </p>
        </div>

        <div className="fc-phead-actions">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="t-btn"
          >
            <FiRefreshCw
              className={`size-4 shrink-0 ${loading ? "animate-spin" : ""}`}
            />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="t-btn-primary shrink-0"
          >
            <FiPlus className="size-4 shrink-0" />
            <span>Nuevo campo</span>
          </button>
        </div>
      </header>

      <div className="min-w-0">
        <DashboardTabs
          activeId={activeEntity}
          onChange={handleEntityChange}
          ariaLabel="Entidades con campos personalizados"
          tabs={CUSTOM_FIELD_ENTITIES.map((ent) => ({
            id: ent.id,
            label: ent.label,
            badge:
              ent.id === activeEntity && !loading
                ? definitions.length
                : undefined,
          }))}
        />
      </div>

      {loading ? (
        <DashboardSectionSkeleton />
      ) : error ? (
        <DashboardErrorState
          title="No pudimos cargar los campos personalizados"
          description={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <section
            aria-label={`Resumen de campos de ${activeEntityMeta.label}`}
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                data-card
                className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-2.5 min-w-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <i className={`${kpi.tickClass} h-3.5!`} aria-hidden="true" />
                  <p className="text-[12.5px] font-semibold text-(--t-muted) truncate">
                    {kpi.label}
                  </p>
                </div>
                <p className="text-[28px] sm:text-[32px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-[12px] text-(--t-muted) truncate">
                  {kpi.caption}
                </p>
              </div>
            ))}
          </section>

          <section
            data-card
            className="t-card rounded-[22px] min-w-0 overflow-hidden"
          >
            <div className="p-4 md:p-5 flex flex-col gap-3 border-b border-(--t-line) lg:flex-row lg:items-center lg:justify-between">
              <div className="t-chead min-w-0">
                <span className="t-disc">
                  <FiSliders className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                      Atributos de {activeEntityMeta.label}
                    </h2>
                    <span className="t-badge shrink-0">
                      {hasActiveFilters
                        ? `${filteredDefinitions.length} / ${definitions.length}`
                        : definitions.length}
                    </span>
                  </div>
                  <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                    Ordenados según prioridad de visualización en formularios
                  </p>
                </div>
              </div>

              {definitions.length > 0 && (
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center min-w-0">
                  <div className="relative flex-1 min-w-0 sm:w-56 sm:flex-initial">
                    <FiSearch
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-(--t-muted)"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar por nombre o clave..."
                      aria-label="Buscar campos personalizados"
                      className="t-input h-9! w-full pl-9! pr-8! text-[13px]!"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Limpiar búsqueda"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-(--t-muted) hover:text-(--t-text) transition-colors"
                      >
                        <FiX className="size-3.5" />
                      </button>
                    )}
                  </div>

                  <fieldset className="flex flex-wrap items-center gap-1.5 border-0 p-0 m-0">
                    <legend className="sr-only">Filtrar por regla</legend>
                    {RULE_FILTER_OPTIONS.map((opt) => {
                      const active = ruleFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRuleFilter(opt.id)}
                          aria-pressed={active}
                          className={`t-chip ${active ? "t-chip-active" : ""}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </fieldset>
                </div>
              )}
            </div>

            {definitions.length === 0 ? (
              <div className="px-4 py-12 md:px-6 flex flex-col items-center justify-center text-center gap-3">
                <span className="t-disc">
                  <FiSliders className="size-4" />
                </span>
                <div className="space-y-1 max-w-md">
                  <h3 className="text-[15.5px] font-semibold text-(--t-text)">
                    Sin campos personalizados en {activeEntityMeta.label}
                  </h3>
                  <p className="text-[13px] text-(--t-muted)">
                    Creá el primer atributo para que aparezca en los formularios
                    de {activeEntityMeta.label.toLowerCase()}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="t-btn-primary mt-1"
                >
                  <FiPlus className="size-4 shrink-0" />
                  <span>Crear campo</span>
                </button>
              </div>
            ) : filteredDefinitions.length === 0 ? (
              <div className="px-4 py-10 md:px-6 flex flex-col items-center justify-center text-center gap-2.5">
                <p className="text-[14px] font-semibold text-(--t-text)">
                  No encontramos coincidencias
                </p>
                <p className="text-[12.5px] text-(--t-muted) max-w-sm">
                  Ajustá la búsqueda o quitá los filtros activos para ver todos
                  los campos de {activeEntityMeta.label.toLowerCase()}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setRuleFilter("all");
                  }}
                  className="t-btn-sm mt-1"
                >
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <CustomFieldsTable
                definitions={filteredDefinitions}
                onEdit={(field) => {
                  setEditingField(field);
                  setModalOpen(true);
                }}
                onDelete={setDeletingField}
              />
            )}
          </section>
        </>
      )}

      {modalOpen && (
        <CustomFieldFormModal
          field={editingField}
          entityLabel={activeEntityMeta.label}
          onClose={() => {
            setModalOpen(false);
            setEditingField(null);
          }}
          onSubmit={handleSubmit}
          onError={(msg) => toast.showError("Error", msg)}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(deletingField)}
        onClose={() => setDeletingField(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar campo personalizado"
        message={`¿Seguro que deseas eliminar "${deletingField?.label ?? ""}"? Los valores existentes no se borrarán de la base, pero el campo dejará de mostrarse en los formularios.`}
        confirmText="Eliminar"
        type="danger"
        isLoading={deleting}
      />

      <ToastContainer
        notifications={toast.notifications}
        onClose={toast.removeNotification}
      />
    </div>
  );
}

export default function CustomFieldsManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <CustomFieldsManagerInner />
    </Suspense>
  );
}
