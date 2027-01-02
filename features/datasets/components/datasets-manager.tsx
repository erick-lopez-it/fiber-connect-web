"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { FiDatabase } from "react-icons/fi";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { ExportFormat } from "@/shared/utils/server-export";
import type { Dataset, DatasetInput } from "../datasets.types";
import { getDatasetRecordsCount } from "../datasets.utils";
import { useDatasets } from "../hooks/use-datasets";
import { DatasetDetailWorkspace } from "./dataset-detail-workspace";
import { DatasetFormModal } from "./dataset-form-modal";
import { DatasetListSidebar } from "./dataset-list-sidebar";
import {
  type DatasetFilter,
  DatasetsToolbarHeader,
} from "./datasets-toolbar-header";

function DatasetsManagerInner() {
  const searchParams = useSearchParams();
  const { user } = useSession();
  const { canAccess } = useRolePermissions();
  const { showSuccess, showError } = useToast();

  const hasAccess = canAccess(user?.role, "datasets");
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const {
    datasets,
    loading,
    error,
    refetch,
    createDataset,
    updateDataset,
    deleteDataset,
    exportDataset,
    aggregateDataset,
  } = useDatasets({ autoFetch: hasAccess });

  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<DatasetFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDataset, setEditingDataset] = useState<Dataset | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    dataset: Dataset;
    hard: boolean;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  useDashboardEntrance(containerRef, [loading]);

  const queryDataset = searchParams.get("dataset");

  useEffect(() => {
    if (datasets.length === 0) {
      setSelectedId(null);
      return;
    }
    if (queryDataset) {
      const match = datasets.find(
        (d) => d.slug === queryDataset || d.id === queryDataset,
      );
      if (match) {
        setSelectedId(match.id);
        return;
      }
    }
    if (!selectedId || !datasets.some((d) => d.id === selectedId)) {
      setSelectedId(datasets[0]?.id ?? null);
    }
  }, [datasets, queryDataset, selectedId]);

  const filteredDatasets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return datasets.filter((d) => {
      if (filter === "PINNED" && !d.dashboardConfig?.pinned) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.slug.toLowerCase().includes(q) ||
        (d.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [datasets, searchTerm, filter]);

  const selectedDataset = useMemo(
    () => datasets.find((d) => d.id === selectedId) ?? null,
    [datasets, selectedId],
  );

  const pinnedCount = useMemo(
    () => datasets.filter((d) => d.dashboardConfig?.pinned).length,
    [datasets],
  );

  const recordsTotal = useMemo(
    () => datasets.reduce((sum, d) => sum + getDatasetRecordsCount(d), 0),
    [datasets],
  );

  const handleSaveDataset = async (values: DatasetInput) => {
    setSubmitting(true);
    try {
      if (editingDataset) {
        await updateDataset(editingDataset.id, values);
        showSuccess("Dataset actualizado");
      } else {
        const created = await createDataset(values);
        if (created?.id) setSelectedId(created.id);
        showSuccess("Dataset creado");
      }
      setFormOpen(false);
      setEditingDataset(null);
    } catch (err) {
      showError(
        "No pudimos guardar el dataset",
        getErrorMessage(err, "Error al guardar el dataset"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setSubmitting(true);
    try {
      await deleteDataset(pendingDelete.dataset.id, {
        hard: pendingDelete.hard,
      });
      showSuccess(
        pendingDelete.hard
          ? "Dataset eliminado definitivamente"
          : "Dataset eliminado",
      );
      setPendingDelete(null);
    } catch (err) {
      showError(
        "No pudimos eliminar el dataset",
        getErrorMessage(err, "Error al eliminar el dataset"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = async (ds: Dataset, format: ExportFormat) => {
    setExportingId(ds.id);
    try {
      await exportDataset(ds, format);
      showSuccess(
        format === "xlsx"
          ? "Planilla Excel descargada"
          : "Archivo CSV descargado",
      );
    } catch (err) {
      showError(
        format === "xlsx"
          ? "No pudimos exportar a Excel"
          : "No pudimos exportar el CSV",
        getErrorMessage(
          err,
          format === "xlsx"
            ? "Error al generar el archivo Excel"
            : "Error al descargar el archivo CSV",
        ),
      );
    } finally {
      setExportingId(null);
    }
  };

  if (!hasAccess) {
    return (
      <DashboardErrorState
        title="Sin permisos para acceder a Datasets"
        description="Necesitás el permiso del módulo Datasets para ver o administrar tablas dinámicas."
      />
    );
  }

  if (loading) return <DashboardPageSkeleton />;

  if (error && datasets.length === 0) {
    return (
      <DashboardErrorState
        title="No pudimos cargar los datasets"
        description={error}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div ref={containerRef} className="space-y-3 min-w-0">
      <DatasetsToolbarHeader
        totalCount={datasets.length}
        pinnedCount={pinnedCount}
        recordsTotal={recordsTotal}
        searchTerm={searchTerm}
        filter={filter}
        onSearchChange={setSearchTerm}
        onFilterChange={setFilter}
        onNewDataset={() => {
          setEditingDataset(null);
          setFormOpen(true);
        }}
      />

      {filteredDatasets.length === 0 ? (
        <div
          data-card
          className="t-card rounded-[22px] p-10 text-center space-y-3"
        >
          <span className="t-disc mx-auto">
            <FiDatabase className="size-4" />
          </span>
          <p className="text-[15px] font-semibold text-(--t-text)">
            {datasets.length === 0
              ? "Todavía no tenés datasets creados"
              : "No hay datasets que coincidan con el filtro"}
          </p>
          <p className="text-[13px] text-(--t-muted)">
            Creá tu primera tabla dinámica o importá desde Excel o CSV.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
          <DatasetListSidebar
            datasets={filteredDatasets}
            selectedId={selectedDataset?.id ?? null}
            exportingId={exportingId}
            isSuperAdmin={isSuperAdmin}
            onSelect={setSelectedId}
            onExport={(ds, format) => void handleExport(ds, format)}
            onEdit={(ds) => {
              setEditingDataset(ds);
              setFormOpen(true);
            }}
            onRequestDelete={(dataset, hard) =>
              setPendingDelete({ dataset, hard })
            }
          />

          {selectedDataset && (
            <DatasetDetailWorkspace
              dataset={selectedDataset}
              exporting={exportingId === selectedDataset.id}
              onExport={(format) => handleExport(selectedDataset, format)}
              onEdit={(ds) => {
                setEditingDataset(ds);
                setFormOpen(true);
              }}
              onRecordsMutated={() => void refetch()}
              onAggregate={aggregateDataset}
            />
          )}
        </div>
      )}

      <DatasetFormModal
        isOpen={formOpen}
        editingDataset={editingDataset}
        isSubmitting={submitting}
        onClose={() => {
          setFormOpen(false);
          setEditingDataset(null);
        }}
        onSubmit={handleSaveDataset}
      />

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
        title={
          pendingDelete?.hard
            ? "Eliminar dataset definitivamente"
            : "Eliminar dataset"
        }
        message={
          pendingDelete?.hard
            ? `Se eliminará permanentemente "${pendingDelete.dataset.name}" junto con todos sus registros (?hard=true). Esta acción no se puede deshacer.`
            : `¿Seguro que querés eliminar el dataset "${pendingDelete?.dataset.name ?? ""}"?`
        }
        confirmText={pendingDelete?.hard ? "Eliminar definitivo" : "Eliminar"}
        type="danger"
        isLoading={submitting}
      />
    </div>
  );
}

export default function DatasetsManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <DatasetsManagerInner />
    </Suspense>
  );
}
