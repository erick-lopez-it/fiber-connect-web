"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import type { ExportFormat } from "@/shared/utils/server-export";
import type { OrderType } from "../components/order-filters";
import {
  computeOrdersSummary,
  countOrdersByStatus,
  exportOrders,
  exportOrdersCsv,
  getUnifiedOrderStatusLabel,
  groupOrdersByDay,
  type OrderDayGroup,
} from "../orders.utils";
import { type BulkConfirmAction, useOrdersActions } from "./use-orders-actions";
import { useUnifiedOrders } from "./use-unified-orders";

export type OrdersTab = "all" | "bench";
export type { BulkConfirmAction, OrderDayGroup };

export function useOrdersManager() {
  const searchParams = useSearchParams();
  const ordersApi = useUnifiedOrders();

  const initialView = searchParams.get("view") ?? searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<OrdersTab>(() =>
    initialView === "bench" ? "bench" : "all",
  );
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? searchParams.get("search") ?? "",
  );
  const [typeFilter, setTypeFilter] = useState<OrderType>(() =>
    initialView === "services"
      ? "SERVICES"
      : initialView === "products"
        ? "PRODUCTS"
        : "ALL",
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    () =>
      searchParams.get("status") ??
      (searchParams.get("filter") === "pending" ? "PENDING" : "ALL"),
  );
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const viewParam =
    activeTab === "bench"
      ? "bench"
      : typeFilter === "SERVICES"
        ? "services"
        : typeFilter === "PRODUCTS"
          ? "products"
          : "";

  useUrlQuerySync(
    { view: viewParam, status: statusFilter, q: searchTerm },
    { view: "", status: "ALL", q: "" },
  );

  useEffect(() => {
    const filter = searchParams.get("filter");
    const status = searchParams.get("status");
    const view = searchParams.get("view") ?? searchParams.get("tab");
    if (filter === "pending" || status === "PENDING")
      setStatusFilter("PENDING");
    if (view === "bench") setActiveTab("bench");
    else if (view === "services") {
      setActiveTab("all");
      setTypeFilter("SERVICES");
    } else if (view === "products") {
      setActiveTab("all");
      setTypeFilter("PRODUCTS");
    } else if (!view) {
      setActiveTab("all");
      setTypeFilter("ALL");
    }
  }, [searchParams]);

  const { unifiedOrders } = ordersApi;
  const typeFilteredOrders = useMemo(
    () =>
      unifiedOrders.filter((o) =>
        typeFilter === "PRODUCTS"
          ? o.type === "PRODUCT"
          : typeFilter === "SERVICES"
            ? o.type === "SERVICE"
            : true,
      ),
    [unifiedOrders, typeFilter],
  );
  const statusCounts = useMemo(
    () => countOrdersByStatus(typeFilteredOrders),
    [typeFilteredOrders],
  );
  const filteredOrders = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return typeFilteredOrders.filter(
      (o) =>
        (o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone?.toLowerCase().includes(q)) &&
        (statusFilter === "ALL" || o.status === statusFilter),
    );
  }, [typeFilteredOrders, searchTerm, statusFilter]);
  const groupedByDay = useMemo(
    () => groupOrdersByDay(filteredOrders),
    [filteredOrders],
  );
  const summary = useMemo(
    () => computeOrdersSummary(unifiedOrders),
    [unifiedOrders],
  );

  const toggleSelectOrder = useCallback((key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const allVisibleSelected =
    filteredOrders.length > 0 &&
    filteredOrders.every((o) => selectedKeys.has(`${o.type}-${o.id}`));

  const toggleSelectAllOrders = useCallback(() => {
    setSelectedKeys(
      allVisibleSelected
        ? new Set()
        : new Set(filteredOrders.map((o) => `${o.type}-${o.id}`)),
    );
  }, [allVisibleSelected, filteredOrders]);

  const clearSelection = useCallback(() => setSelectedKeys(new Set()), []);

  const selectedOrdersList = useMemo(
    () => filteredOrders.filter((o) => selectedKeys.has(`${o.type}-${o.id}`)),
    [filteredOrders, selectedKeys],
  );

  const actions = useOrdersActions(
    ordersApi,
    selectedOrdersList,
    clearSelection,
  );

  const currentOrdersLabel =
    activeTab === "bench"
      ? "Tablero"
      : typeFilter === "PRODUCTS"
        ? "Pedidos de productos"
        : typeFilter === "SERVICES"
          ? "Solicitudes de servicios"
          : "Todas las órdenes";

  return {
    loading: ordersApi.loading,
    error: ordersApi.error,
    refetch: ordersApi.refetch,
    activeTab,
    setActiveTab,
    searchTerm,
    setSearchTerm,
    typeFilter,
    setTypeFilter,
    statusFilter,
    setStatusFilter,
    unifiedOrders,
    statusCounts,
    filteredOrders,
    groupedByDay,
    selectedKeys,
    clearSelection,
    allVisibleSelected,
    selectedOrdersList,
    summary,
    currentOrdersLabel,
    getStatusLabel: getUnifiedOrderStatusLabel,
    toggleSelectOrder,
    toggleSelectAllOrders,
    handleExportOrdersList: exportOrders,
    handleExportOrders: (format: ExportFormat = "xlsx") =>
      exportOrders(filteredOrders, "ordenes-fiber-connect", format),
    handleExportCsv: () =>
      exportOrdersCsv(filteredOrders, "ordenes-fiber-connect.csv"),
    ...actions,
  };
}
