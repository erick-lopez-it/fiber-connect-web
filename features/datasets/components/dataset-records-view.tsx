"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FiPlus, FiRefreshCw, FiSearch, FiUploadCloud } from "react-icons/fi";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { useToast } from "@/shared/ui/toast-provider";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type { ExportFormat } from "@/shared/utils/server-export";
import type {
  Dataset,
  DatasetRecord,
  DatasetRecordPayload,
} from "../datasets.types";
import { useDatasetRecords } from "../hooks/use-dataset-records";
import { DatasetRecordModal } from "./dataset-record-modal";
import { DatasetRecordsTable } from "./dataset-records-table";

interface DatasetRecordsViewProps {
  dataset: Dataset;
  onExport: (format: ExportFormat) => Promise<void>;
  exporting: boolean;
  onRecordsMutated?: () => void;
}

const PAGE_SIZE = 20;

export function DatasetRecordsView({
  dataset,
  onExport,
  exporting,
  onRecordsMutated,
}: DatasetRecordsViewProps) {
  const { showSuccess, showError } = useToast();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DatasetRecord | null>(
    null,
  );
  const [deletingRecord, setDeletingRecord] = useState<DatasetRecord | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    records,
    pagination,
    loading,
    error,
    refetch,
    createRecord,
    updateRecord,
    deleteRecord,
  } = useDatasetRecords(dataset.id, {
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
  });

  const handleSaveRecord = async (payload: DatasetRecordPayload) => {
    setSubmitting(true);
    try {
      if (editingRecord) {
        await updateRecord(editingRecord.id, payload);
        showSuccess("Registro actualizado");
      } else {
        await createRecord(payload);
        showSuccess("Registro creado");
      }
      setModalOpen(false);
      setEditingRecord(null);
      onRecordsMutated?.();
    } catch (err) {
      showError(
        "No pudimos guardar el registro",
        getErrorMessage(err, "Error al guardar el registro"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    setSubmitting(true);
    try {
      await deleteRecord(deletingRecord.id);
      showSuccess("Registro eliminado");
      setDeletingRecord(null);
      onRecordsMutated?.();
    } catch (err) {
      showError(
        "No pudimos eliminar el registro",
        getErrorMessage(err, "Error al eliminar el registro"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3 min-w-0">
      <div className="t-card rounded-[22px] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between min-w-0">
        <div className="relative w-full min-w-0 sm:max-w-sm">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
          <input
            type="search"
            aria-label="Buscar registros del dataset"
            placeholder="Buscar en registros…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="t-input t-input-search w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="t-btn-sm disabled:opacity-50"
          >
            <FiRefreshCw className="size-3.5" />
            Recargar
          </button>
          <ExportActionMenu
            size="sm"
            loading={exporting}
            onExportXlsx={() => void onExport("xlsx")}
            onExportCsv={() => void onExport("csv")}
          />
          <button
            type="button"
            onClick={() => {
              setEditingRecord(null);
              setModalOpen(true);
            }}
            className="t-btn-primary h-9 px-3.5 text-[12.5px]"
          >
            <FiPlus className="size-3.5" />
            Nuevo registro
          </button>
        </div>
      </div>

      {error ? (
        <DashboardErrorState
          title="No pudimos cargar los registros"
          description={error}
          onRetry={() => void refetch()}
        />
      ) : loading ? (
        <div className="t-card rounded-[22px] p-5 space-y-3" aria-busy="true">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="fc-skeleton h-9 w-full rounded-[12px]" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="t-card rounded-[22px] p-8 text-center space-y-3">
          <p className="text-[14px] font-semibold text-(--t-text)">
            {debouncedSearch
              ? "Sin resultados para la búsqueda"
              : "Este dataset todavía no tiene registros"}
          </p>
          <p className="text-[12.5px] text-(--t-muted)">
            Agregá registros manualmente o importalos desde Excel o CSV.
          </p>
          {!debouncedSearch && (
            <div className="pt-1">
              <Link href="/dashboard/imports" className="t-btn-sm inline-flex">
                <FiUploadCloud className="size-3.5" />
                Importar planilla
              </Link>
            </div>
          )}
        </div>
      ) : (
        <DatasetRecordsTable
          dataset={dataset}
          records={records}
          pagination={pagination}
          onPageChange={setPage}
          onEdit={(rec) => {
            setEditingRecord(rec);
            setModalOpen(true);
          }}
          onDelete={setDeletingRecord}
        />
      )}

      <DatasetRecordModal
        isOpen={modalOpen}
        dataset={dataset}
        editingRecord={editingRecord}
        isSubmitting={submitting}
        onClose={() => {
          setModalOpen(false);
          setEditingRecord(null);
        }}
        onSubmit={handleSaveRecord}
      />

      <ConfirmModal
        isOpen={Boolean(deletingRecord)}
        onClose={() => setDeletingRecord(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar registro"
        message="Esta acción eliminará el registro seleccionado del dataset. ¿Querés continuar?"
        confirmText="Eliminar"
        type="danger"
        isLoading={submitting}
      />
    </div>
  );
}
