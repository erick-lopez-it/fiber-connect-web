"use client";

import { Suspense, useRef, useState } from "react";
import { FiCheck, FiRefreshCw } from "react-icons/fi";
import { useSession } from "@/shared/auth/session-context";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ToastContainer } from "@/shared/ui/toast";
import { useToast } from "@/shared/ui/toast-provider";
import { useImportWizard } from "../hooks/use-import-wizard";
import { useImports } from "../hooks/use-imports";
import ImportHistoryTab from "./import-history-tab";
import ImportStepMapping from "./import-step-mapping";
import ImportStepResult from "./import-step-result";
import ImportStepSource from "./import-step-source";

type ImportsTab = "wizard" | "history";

const WIZARD_STEPS = [
  { id: 1, label: "Archivo y destino", hint: "Origen y modo de escritura" },
  { id: 2, label: "Preview y mapeo", hint: "Asignación de columnas" },
  { id: 3, label: "Resumen", hint: "Resultado del lote" },
] as const;

function ImportsManagerInner() {
  const { user } = useSession();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const toast = useToast();
  const containerRef = useRef<HTMLDivElement>(null);

  const imports = useImports();
  const [activeTab, setActiveTab] = useState<ImportsTab>("wizard");
  const wizard = useImportWizard({
    previewImport: imports.previewImport,
    commitImport: imports.commitImport,
    showSuccess: toast.showSuccess,
    showError: toast.showError,
  });

  useDashboardEntrance(containerRef, [activeTab, wizard.step]);

  return (
    <div ref={containerRef} className="min-w-0 space-y-3">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.06] text-(--t-text)">
            Importaciones
          </h1>
          <p className="mt-1.5 text-[13.5px] sm:text-[14px] text-(--t-muted)">
            Importe datos desde Excel o CSV hacia entidades o datasets del
            sistema.
          </p>
        </div>

        {activeTab === "history" && (
          <div className="fc-phead-actions">
            <button
              type="button"
              onClick={() => void imports.refetchBatches()}
              disabled={imports.loadingBatches}
              className="t-btn"
            >
              <FiRefreshCw
                className={`size-4 shrink-0 ${imports.loadingBatches ? "animate-spin" : ""}`}
              />
              <span>Actualizar</span>
            </button>
          </div>
        )}
      </header>

      <DashboardTabs
        activeId={activeTab}
        onChange={setActiveTab}
        ariaLabel="Secciones de importación"
        tabs={[
          { id: "wizard", label: "Nueva importación" },
          {
            id: "history",
            label: "Historial de lotes",
            badge: imports.batches.length,
          },
        ]}
      />

      {activeTab === "wizard" ? (
        <div className="min-w-0 space-y-3">
          <ol
            data-card
            aria-label="Progreso de importación"
            className="t-card rounded-[22px] grid grid-cols-1 gap-1.5 p-2.5 sm:grid-cols-3 sm:gap-2 sm:p-3 min-w-0"
          >
            {WIZARD_STEPS.map((item) => {
              const active = wizard.step === item.id;
              const done = wizard.step > item.id;
              return (
                <li
                  key={item.id}
                  aria-current={active ? "step" : undefined}
                  className={`flex items-center gap-3 min-w-0 rounded-[14px] px-3 py-2.5 transition-colors ${
                    active ? "bg-(--t-card-2)" : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`t-tick ${active || done ? "" : "t-tick-muted"}`}
                  />
                  <span
                    className={`t-badge shrink-0 ${active ? "t-badge-accent" : ""}`}
                  >
                    {done ? <FiCheck className="size-3" /> : item.id}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-[13.5px] font-semibold ${
                        active || done ? "text-(--t-text)" : "text-(--t-muted)"
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="truncate text-[12px] text-(--t-muted)">
                      {item.hint}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          {wizard.step === 1 && (
            <ImportStepSource
              config={wizard.config}
              onChangeConfig={wizard.updateConfig}
              fileName={wizard.fileName}
              parsedCsv={wizard.parsedCsv}
              parseError={wizard.parseError}
              datasets={imports.datasets}
              loadingDatasets={imports.loadingDatasets}
              previewing={imports.previewing}
              onSelectFile={wizard.handleSelectFile}
              onContinue={() => void wizard.handleRunPreview()}
            />
          )}

          {wizard.step === 2 && wizard.parsedCsv && (
            <ImportStepMapping
              targetKind={wizard.config.targetKind}
              targetEntity={wizard.config.targetEntity}
              preview={wizard.preview}
              rows={wizard.parsedCsv.rows}
              columnMapping={wizard.columnMapping}
              onError={wizard.onError}
              autoCreateCustomFields={wizard.autoCreateCustomFields}
              committing={imports.committing}
              onUpdateColumn={wizard.handleUpdateColumn}
              onChangeOnError={wizard.setOnError}
              onChangeAutoCreate={wizard.setAutoCreateCustomFields}
              onBack={() => wizard.setStep(1)}
              onCommit={() => void wizard.handleCommit()}
            />
          )}

          {wizard.step === 3 && wizard.commitResult && (
            <ImportStepResult
              result={wizard.commitResult}
              fileName={wizard.fileName}
              onStartNew={wizard.resetWizard}
              onViewHistory={() => {
                setActiveTab("history");
                void imports.refetchBatches();
              }}
            />
          )}
        </div>
      ) : (
        <ImportHistoryTab
          batches={imports.batches}
          loading={imports.loadingBatches}
          error={imports.batchesError}
          isSuperAdmin={isSuperAdmin}
          rollingBackId={imports.rollingBackId}
          loadingDetail={imports.loadingDetail}
          onRefetch={imports.refetchBatches}
          onFetchDetail={imports.fetchBatchDetail}
          onRollback={imports.rollbackBatch}
          onSuccess={toast.showSuccess}
          onError={toast.showError}
        />
      )}

      <ToastContainer
        notifications={toast.notifications}
        onClose={toast.removeNotification}
      />
    </div>
  );
}

export default function ImportsManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ImportsManagerInner />
    </Suspense>
  );
}
