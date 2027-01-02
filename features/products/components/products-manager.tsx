"use client";

import { Suspense, useRef } from "react";
import { FiPlus, FiSearch } from "react-icons/fi";
import ProductFormModal from "@/features/products/components/product-form-modal";
import { ProductsBulkBar } from "@/features/products/components/products-bulk-bar";
import { ProductsBulkPriceModal } from "@/features/products/components/products-bulk-price-modal";
import { ProductsCatalogueGrid } from "@/features/products/components/products-catalogue-grid";
import { ProductsInventoryStrip } from "@/features/products/components/products-inventory-strip";
import { ProductsTableView } from "@/features/products/components/products-table-view";
import { useProductsManager } from "@/features/products/hooks/use-products-manager";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import ConfirmModal from "@/shared/ui/confirm-modal";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { ToastContainer } from "@/shared/ui/toast";
import { formatCurrency } from "@/shared/utils/formatters";

function ProductsManagerInner() {
  const state = useProductsManager();
  const containerRef = useRef<HTMLDivElement>(null);

  useDashboardEntrance(containerRef, [state.loading, state.activeTab]);

  if (state.loading) return <DashboardPageSkeleton />;

  if (state.error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar los productos"
        description={state.error}
        onRetry={() => void state.refetch()}
      />
    );
  }

  return (
    <div ref={containerRef} className="space-y-4">
      <header className="fc-phead">
        <div className="fc-phead-text">
          <SplitHeadline
            text="Productos"
            className="text-[28px] sm:text-[34px] font-semibold leading-[1.06] tracking-[-0.025em] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {state.counts.ALL} productos · {state.counts.LOW_STOCK} stock bajo ·
            Stock valorizado: {formatCurrency(state.counts.STOCK_VALUE)}
          </p>
        </div>

        <div className="fc-phead-actions">
          <ExportActionMenu
            disabled={state.filteredProducts.length === 0}
            onExportXlsx={() => state.handleExportProducts("xlsx")}
            onExportCsv={() => state.handleExportProducts("csv")}
          />
          {state.canManage && (
            <button
              type="button"
              onClick={() => state.openModal()}
              className="t-btn-primary shrink-0"
            >
              <FiPlus className="size-4" />
              Nuevo producto
            </button>
          )}
        </div>
      </header>

      <ProductsInventoryStrip
        counts={state.counts}
        chipFilter={state.chipFilter}
        onSelectFilter={state.setChipFilter}
      />

      <div
        data-card
        className="t-card rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-3 md:flex-row md:items-center"
      >
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <DashboardTabs
            activeId={state.activeTab}
            onChange={state.setActiveTab}
            ariaLabel="Vistas de productos"
            tabs={[
              { id: "catalogue", label: "Catálogo", badge: state.counts.ALL },
              { id: "table", label: "Tabla" },
            ]}
          />
          <span className="t-badge tabular-nums">
            {state.filteredProducts.length}{" "}
            {state.filteredProducts.length === 1 ? "resultado" : "resultados"}
          </span>
        </div>

        <div className="relative w-full md:max-w-xs shrink-0">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
          <input
            type="text"
            aria-label="Buscar productos"
            placeholder="Buscar productos…"
            value={state.searchTerm}
            onChange={(e) => state.setSearchTerm(e.target.value)}
            className="t-input t-input-search w-full"
          />
        </div>
      </div>

      {state.activeTab === "table" ? (
        <ProductsTableView
          products={state.filteredProducts}
          searchTerm={state.searchTerm}
          canManage={state.canManage}
          lowStockThreshold={state.lowStockThreshold}
          selectedIds={state.selectedIds}
          allVisibleSelected={state.allVisibleSelected}
          updatingStockId={state.updatingStockId}
          onToggleSelectAll={state.toggleSelectAllProducts}
          onToggleSelect={state.toggleSelectProduct}
          onQuickStock={(product, delta) =>
            void state.handleQuickStock(product, delta)
          }
          onEdit={state.openModal}
          onDelete={state.setDeleteConfirm}
        />
      ) : (
        <ProductsCatalogueGrid
          products={state.filteredProducts}
          searchTerm={state.searchTerm}
          canManage={state.canManage}
          lowStockThreshold={state.lowStockThreshold}
          selectedIds={state.selectedIds}
          updatingStockId={state.updatingStockId}
          onToggleSelect={state.toggleSelectProduct}
          onQuickStock={(product, delta) =>
            void state.handleQuickStock(product, delta)
          }
          onEdit={state.openModal}
          onDelete={state.setDeleteConfirm}
        />
      )}

      {state.showFormModal && (
        <ProductFormModal
          product={state.editingProduct}
          onClose={state.closeModal}
          onSuccess={(msg) => state.toast.showSuccess("Éxito", msg)}
          onError={(msg) => state.toast.showError("Error", msg)}
          onRefetch={state.refetch}
        />
      )}

      {state.deleteConfirm && (
        <ConfirmModal
          isOpen={true}
          title="Confirmar eliminación"
          message="¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer."
          onConfirm={() => {
            if (state.deleteConfirm) {
              void state.handleDelete(state.deleteConfirm);
            }
          }}
          onClose={() => state.setDeleteConfirm(null)}
          type="danger"
        />
      )}

      {state.canManage && (
        <ProductsBulkBar
          selectedCount={state.selectedIds.size}
          disabled={Boolean(state.bulkProgress)}
          onOpenPriceModal={() => state.setShowPriceModal(true)}
          onRequestToggleActive={state.setBulkActiveConfirm}
          onClearSelection={state.clearSelection}
        />
      )}

      <ProductsBulkPriceModal
        isOpen={state.showPriceModal}
        selectedProducts={state.selectedProducts}
        bulkProgress={state.bulkProgress}
        onClose={() => state.setShowPriceModal(false)}
        onApply={state.handleBulkPriceApply}
      />

      <ConfirmModal
        isOpen={state.bulkActiveConfirm !== null}
        onClose={() => state.setBulkActiveConfirm(null)}
        onConfirm={() => {
          const nextActive = state.bulkActiveConfirm;
          state.setBulkActiveConfirm(null);
          if (nextActive !== null)
            void state.handleBulkToggleActive(nextActive);
        }}
        title={
          state.bulkActiveConfirm
            ? "Activar productos seleccionados"
            : "Desactivar productos seleccionados"
        }
        message={
          state.bulkActiveConfirm
            ? `¿Querés activar los ${state.selectedProducts.length} productos seleccionados?`
            : `¿Querés desactivar los ${state.selectedProducts.length} productos seleccionados? Dejarán de mostrarse en el catálogo público.`
        }
        confirmText={state.bulkActiveConfirm ? "Activar" : "Desactivar"}
        type={state.bulkActiveConfirm ? "info" : "warning"}
        isLoading={Boolean(state.bulkProgress)}
      />

      <ToastContainer
        notifications={state.toast.notifications}
        onClose={state.toast.removeNotification}
      />
    </div>
  );
}

export default function ProductsManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ProductsManagerInner />
    </Suspense>
  );
}
