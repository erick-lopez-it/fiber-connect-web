"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useServiceOrders } from "@/features/orders/hooks/use-service-orders";
import { useServices } from "@/features/services/hooks/use-services";
import type { Service } from "@/features/services/services.types";
import { useSession } from "@/shared/auth/session-context";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { useToast } from "@/shared/ui/toast-provider";
import { downloadStructuredCsv } from "@/shared/utils/csv-export";
import type { ExportFormat } from "@/shared/utils/server-export";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";

const SERVICE_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "name", label: "Nombre", type: "text", width: 28 },
  { key: "description", label: "Descripción", type: "text", width: 40 },
  { key: "isActive", label: "Activo", type: "boolean" },
  { key: "requests", label: "Solicitudes", type: "integer", sumTotal: true },
  { key: "pending", label: "Pendientes", type: "integer", sumTotal: true },
];

export type ServicesTab = "catalogue" | "table";
export type ServiceFilter = "ALL" | "ACTIVE" | "INACTIVE";

export function useServicesManager() {
  const searchParams = useSearchParams();
  const { user } = useSession();
  const {
    services,
    loading,
    error,
    refetch,
    createService,
    updateService,
    deleteService,
  } = useServices();
  const { orders: serviceOrders } = useServiceOrders();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<ServicesTab>(() =>
    searchParams.get("tab") === "table" ? "table" : "catalogue",
  );
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? searchParams.get("search") ?? "",
  );
  const [filter, setFilter] = useState<ServiceFilter>("ALL");
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const canManage = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  useUrlQuerySync(
    { tab: activeTab, q: searchTerm },
    { tab: "catalogue", q: "" },
  );

  const demandByService = useMemo(() => {
    const map = new Map<string, { total: number; pending: number }>();
    for (const order of serviceOrders ?? []) {
      const cur = map.get(order.serviceId) ?? { total: 0, pending: 0 };
      cur.total += 1;
      if (order.status === "PENDING") cur.pending += 1;
      map.set(order.serviceId, cur);
    }
    return map;
  }, [serviceOrders]);

  const counts = useMemo(() => {
    const list = services ?? [];
    const orders = serviceOrders ?? [];
    return {
      ALL: list.length,
      ACTIVE: list.filter((s) => s.isActive).length,
      INACTIVE: list.filter((s) => !s.isActive).length,
      TOTAL_REQUESTS: orders.length,
      PENDING_REQUESTS: orders.filter((o) => o.status === "PENDING").length,
    };
  }, [services, serviceOrders]);

  const filteredServices = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return (services ?? []).filter((service) => {
      const matchesSearch =
        service.name.toLowerCase().includes(q) ||
        service.description?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (filter === "ACTIVE") return service.isActive;
      if (filter === "INACTIVE") return !service.isActive;
      return true;
    });
  }, [services, searchTerm, filter]);

  const openModal = (service?: Service) => {
    setEditingService(service || null);
    setShowFormModal(true);
  };

  const closeModal = () => {
    setShowFormModal(false);
    setEditingService(null);
  };

  const handleSubmit = async (data: {
    name: string;
    description: string | null;
    isActive: boolean;
  }) => {
    if (editingService) await updateService(editingService.id, data);
    else await createService(data);
    await refetch();
    closeModal();
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteService(id);
      setDeleteConfirm(null);
      await refetch();
      toast.showSuccess("Éxito", "Servicio eliminado correctamente");
    } catch {
      toast.showError("Error", "Error al eliminar servicio");
    }
  };

  const handleToggleActive = async (service: Service) => {
    setTogglingId(service.id);
    try {
      await updateService(service.id, { isActive: !service.isActive });
      await refetch();
      toast.showSuccess(
        "Estado actualizado",
        `${service.name} ahora está ${!service.isActive ? "activo" : "inactivo"}`,
      );
    } catch {
      toast.showError("Error", "No se pudo cambiar el estado del servicio");
    } finally {
      setTogglingId(null);
    }
  };

  const handleExportServices = (format: ExportFormat = "xlsx") => {
    const rows = filteredServices.map((s) => {
      const demand = demandByService.get(s.id) ?? { total: 0, pending: 0 };
      return {
        name: s.name,
        description: s.description ?? "",
        isActive: s.isActive,
        requests: demand.total,
        pending: demand.pending,
      };
    });
    if (format === "xlsx") {
      downloadXlsx({
        filename: "servicios-fiber-connect.xlsx",
        title: "Catálogo de servicios",
        subtitle: `${rows.length} servicios filtrados`,
        sheetName: "Servicios",
        columns: SERVICE_EXPORT_COLUMNS,
        rows,
        includeSummarySheet: true,
        metadata: [
          { label: "Activos", value: counts.ACTIVE },
          { label: "Inactivos", value: counts.INACTIVE },
          { label: "Solicitudes totales", value: counts.TOTAL_REQUESTS },
        ],
      });
    } else {
      downloadStructuredCsv({
        filename: "servicios-fiber-connect.csv",
        columns: SERVICE_EXPORT_COLUMNS,
        rows,
      });
    }
  };

  const handleExportCsv = () => handleExportServices("csv");

  return {
    loading,
    error,
    refetch,
    canManage,
    toast,
    activeTab,
    setActiveTab,
    searchTerm,
    setSearchTerm,
    filter,
    setFilter,
    counts,
    demandByService,
    filteredServices,
    showFormModal,
    editingService,
    openModal,
    closeModal,
    deleteConfirm,
    setDeleteConfirm,
    togglingId,
    handleSubmit,
    handleDelete,
    handleToggleActive,
    handleExportServices,
    handleExportCsv,
  };
}
