"use client";

import { Suspense, useRef } from "react";
import { useDashboardEntrance } from "@/shared/hooks/use-dashboard-entrance";
import { SplitHeadline } from "@/shared/ui/dashboard-animated-text";
import { DashboardErrorState } from "@/shared/ui/dashboard-error-state";
import { DashboardPageSkeleton } from "@/shared/ui/dashboard-skeletons";
import { DashboardTabs } from "@/shared/ui/dashboard-tabs";
import { ExportActionMenu } from "@/shared/ui/export-action-menu";
import { ToastContainer } from "@/shared/ui/toast";
import { formatCurrency } from "@/shared/utils/formatters";
import { useOrdersManager } from "../hooks/use-orders-manager";
import OrderFilters from "./order-filters";
import OrderKanban from "./order-kanban";
import OrdersBulkAndModals from "./orders-bulk-and-modals";
import OrdersListView from "./orders-list-view";
import OrdersSummaryStrip from "./orders-summary-strip";

function OrdersManagerInner() {
  const state = useOrdersManager();
  const containerRef = useRef<HTMLDivElement>(null);

  useDashboardEntrance(containerRef, [state.loading, state.activeTab]);

  if (state.loading) {
    return <DashboardPageSkeleton />;
  }

  if (state.error) {
    return (
      <DashboardErrorState
        title="No pudimos cargar las órdenes"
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
            text="Órdenes"
            className="text-[28px] sm:text-[34px] font-semibold leading-[1.06] tracking-[-0.025em] text-(--t-text)"
          />
          <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
            {state.unifiedOrders.length} órdenes registradas ·{" "}
            {state.summary.pendingCount} pendientes ·{" "}
            {formatCurrency(state.summary.unpaidTotal)} por cobrar
          </p>
        </div>

        <div className="fc-phead-actions">
          <ExportActionMenu
            disabled={state.filteredOrders.length === 0}
            onExportXlsx={() => state.handleExportOrders("xlsx")}
            onExportCsv={() => state.handleExportOrders("csv")}
          />
        </div>
      </header>

      <OrdersSummaryStrip
        paidTotal={state.summary.paidTotal}
        unpaidTotal={state.summary.unpaidTotal}
        totalCount={state.unifiedOrders.length}
        pendingCount={state.summary.pendingCount}
        inProgressCount={
          state.statusCounts.PROCESSING + state.statusCounts.CONFIRMED
        }
        completedCount={state.statusCounts.COMPLETED}
      />

      <DashboardTabs
        activeId={state.activeTab}
        onChange={state.setActiveTab}
        ariaLabel="Vistas de órdenes"
        tabs={[
          {
            id: "all",
            label: "Todas las órdenes",
            badge: state.unifiedOrders.length,
          },
          { id: "bench", label: "Tablero", badge: state.summary.pendingCount },
        ]}
      />

      {state.activeTab === "all" ? (
        <div className="space-y-3.5">
          <OrderFilters
            searchTerm={state.searchTerm}
            typeFilter={state.typeFilter}
            statusFilter={state.statusFilter}
            statusCounts={state.statusCounts}
            onSearchChange={state.setSearchTerm}
            onTypeChange={state.setTypeFilter}
            onStatusChange={state.setStatusFilter}
          />

          <OrdersListView
            filteredOrders={state.filteredOrders}
            groupedByDay={state.groupedByDay}
            selectedKeys={state.selectedKeys}
            allVisibleSelected={state.allVisibleSelected}
            onToggleSelect={state.toggleSelectOrder}
            onToggleSelectAll={state.toggleSelectAllOrders}
            onViewDetails={(order) => void state.handleViewDetails(order)}
            onStatusChange={state.handleStatusChange}
            onPaymentToggle={(order, isPaid) =>
              void state.handlePaymentToggle(order, isPaid)
            }
            onWhatsappSent={(orderId) => void state.handleWhatsappSent(orderId)}
            getStatusLabel={state.getStatusLabel}
          />
        </div>
      ) : (
        <OrderKanban
          orders={state.unifiedOrders}
          onViewDetails={state.handleViewDetails}
          onStatusChange={state.handleStatusChange}
        />
      )}

      <OrdersBulkAndModals
        selectedOrder={state.selectedOrder}
        selectedServiceOrder={state.selectedServiceOrder}
        showDetailModal={state.showDetailModal}
        showServiceDetailModal={state.showServiceDetailModal}
        onCloseProductModal={state.closeProductModal}
        onCloseServiceModal={state.closeServiceModal}
        onStatusChange={state.handleStatusChange}
        onPaymentToggle={(order, isPaid) =>
          void state.handlePaymentToggle(order, isPaid)
        }
        selectedCount={state.selectedKeys.size}
        selectedOrdersList={state.selectedOrdersList}
        bulkBusy={state.bulkBusy}
        onClearSelection={state.clearSelection}
        onExportSelected={state.handleExportOrdersList}
        cancelConfirmOrder={state.cancelConfirmOrder}
        onCloseCancelConfirm={() => state.setCancelConfirmOrder(null)}
        onConfirmCancel={(order) =>
          void state.executeStatusChange(order, "CANCELLED")
        }
        bulkConfirmAction={state.bulkConfirmAction}
        onRequestBulkAction={state.setBulkConfirmAction}
        onConfirmBulkPaid={() => void state.handleBulkMarkPaid()}
        onConfirmBulkComplete={() => void state.handleBulkComplete()}
      />

      <ToastContainer
        notifications={state.notifications}
        onClose={state.removeNotification}
      />
    </div>
  );
}

export default function OrdersManager() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <OrdersManagerInner />
    </Suspense>
  );
}
