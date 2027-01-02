"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { StockChip } from "@/features/products/components/products-inventory-strip";
import { useProducts } from "@/features/products/hooks/use-products";
import type { Product } from "@/features/products/products.types";
import {
  calculateAdjustedPrice,
  type PriceRoundingStep,
} from "@/features/products/products-price.utils";
import { productsApi } from "@/features/products/services/products.service";
import { useSession } from "@/shared/auth/session-context";
import { useCompanySettings } from "@/shared/hooks/use-company-settings";
import { useUrlQuerySync } from "@/shared/hooks/use-url-query-sync";
import { useToast } from "@/shared/ui/toast-provider";
import { downloadStructuredCsv } from "@/shared/utils/csv-export";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { moneyToNumber } from "@/shared/utils/money";
import type { ExportFormat } from "@/shared/utils/server-export";
import { downloadXlsx, type ExportColumn } from "@/shared/utils/xlsx-export";

const PRODUCT_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "name", label: "Nombre", type: "text", width: 28 },
  { key: "description", label: "Descripción", type: "text", width: 38 },
  { key: "price", label: "Precio", type: "currency", sumTotal: false },
  { key: "stock", label: "Stock", type: "integer", sumTotal: true },
  {
    key: "stockValue",
    label: "Valor en stock",
    type: "currency",
    sumTotal: true,
  },
  { key: "isActive", label: "Activo", type: "boolean" },
];

export type ProductsTab = "catalogue" | "table";

export function useProductsManager() {
  const searchParams = useSearchParams();
  const { user } = useSession();
  const { products, loading, error, refetch, updateProduct, deleteProduct } =
    useProducts();
  const { company } = useCompanySettings();
  const lowStockThreshold = company.lowStockThreshold;
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<ProductsTab>(() =>
    searchParams.get("tab") === "table" ? "table" : "catalogue",
  );
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? searchParams.get("search") ?? "",
  );
  const [chipFilter, setChipFilter] = useState<StockChip>(() => {
    const f = searchParams.get("filter");
    if (f === "low-stock" || f === "LOW_STOCK") return "LOW_STOCK";
    if (f === "out-of-stock" || f === "OUT_OF_STOCK") return "OUT_OF_STOCK";
    if (f === "ACTIVE" || f === "INACTIVE") return f;
    return "ALL";
  });
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [bulkActiveConfirm, setBulkActiveConfirm] = useState<boolean | null>(
    null,
  );
  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);

  const canManage = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  useUrlQuerySync(
    { tab: activeTab, q: searchTerm, filter: chipFilter },
    { tab: "catalogue", q: "", filter: "ALL" },
  );

  useEffect(() => {
    const f = searchParams.get("filter");
    if (f === "low-stock") setChipFilter("LOW_STOCK");
    else if (f === "out-of-stock") setChipFilter("OUT_OF_STOCK");

    if (searchParams.get("new") === "1" && canManage) {
      setEditingProduct(null);
      setShowFormModal(true);
    }
  }, [searchParams, canManage]);

  const counts = useMemo(() => {
    const list = products ?? [];
    const stockValue = list.reduce(
      (sum, p) =>
        p.isActive ? sum + moneyToNumber(p.price) * Math.max(0, p.stock) : sum,
      0,
    );
    const activeCount = list.filter((p) => p.isActive).length;
    const lowCount = list.filter(
      (p) => p.isActive && p.stock > 0 && p.stock < lowStockThreshold,
    ).length;
    const outCount = list.filter((p) => p.isActive && p.stock === 0).length;
    return {
      ALL: list.length,
      ACTIVE: activeCount,
      HEALTHY: Math.max(0, activeCount - lowCount - outCount),
      LOW_STOCK: lowCount,
      OUT_OF_STOCK: outCount,
      INACTIVE: list.filter((p) => !p.isActive).length,
      STOCK_VALUE: stockValue,
    };
  }, [products, lowStockThreshold]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return (products ?? []).filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(q) ||
        product.description?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (chipFilter === "ACTIVE") return product.isActive;
      if (chipFilter === "LOW_STOCK") {
        return (
          product.isActive &&
          product.stock > 0 &&
          product.stock < lowStockThreshold
        );
      }
      if (chipFilter === "INACTIVE") return !product.isActive;
      if (chipFilter === "OUT_OF_STOCK") {
        return product.isActive && product.stock === 0;
      }
      return true;
    });
  }, [products, searchTerm, chipFilter, lowStockThreshold]);

  const selectedProducts = useMemo(
    () => filteredProducts.filter((p) => selectedIds.has(p.id)),
    [filteredProducts, selectedIds],
  );

  const allVisibleSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.has(p.id));

  const openModal = (product?: Product) => {
    setEditingProduct(product || null);
    setShowFormModal(true);
  };

  const closeModal = () => {
    setShowFormModal(false);
    setEditingProduct(null);
  };

  const toggleSelectProduct = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllProducts = () => {
    setSelectedIds(
      allVisibleSelected
        ? new Set()
        : new Set(filteredProducts.map((p) => p.id)),
    );
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct(id);
      setDeleteConfirm(null);
      await refetch();
      toast.showSuccess("Éxito", "Producto eliminado correctamente");
    } catch {
      toast.showError("Error", "Error al eliminar producto");
    }
  };

  const handleQuickStock = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    if (nextStock === product.stock) return;
    setUpdatingStockId(product.id);
    try {
      await updateProduct(product.id, { stock: nextStock });
      await refetch();
      toast.showSuccess(
        "Stock actualizado",
        `${product.name}: ${nextStock} u.`,
      );
    } catch {
      toast.showError("Error", "No se pudo ajustar el stock");
    } finally {
      setUpdatingStockId(null);
    }
  };

  const handleExportProducts = (format: ExportFormat = "xlsx") => {
    const rows = filteredProducts.map((p) => {
      const price = moneyToNumber(p.price);
      const stock = Math.max(0, p.stock);
      return {
        name: p.name,
        description: p.description ?? "",
        price,
        stock,
        stockValue: price * stock,
        isActive: p.isActive,
      };
    });
    if (format === "xlsx") {
      downloadXlsx({
        filename: "productos-fiber-connect.xlsx",
        title: "Catálogo de productos",
        subtitle: `${rows.length} productos filtrados`,
        sheetName: "Productos",
        columns: PRODUCT_EXPORT_COLUMNS,
        rows,
        includeSummarySheet: true,
        metadata: [
          { label: "Activos", value: counts.ACTIVE },
          { label: "Stock bajo", value: counts.LOW_STOCK },
          { label: "Sin stock", value: counts.OUT_OF_STOCK },
        ],
      });
    } else {
      downloadStructuredCsv({
        filename: "productos-fiber-connect.csv",
        columns: PRODUCT_EXPORT_COLUMNS,
        rows,
      });
    }
  };

  const handleExportCsv = () => handleExportProducts("csv");

  const handleBulkToggleActive = async (nextActive: boolean) => {
    if (selectedProducts.length === 0) return;
    setBulkProgress(`${selectedProducts.length}/${selectedProducts.length}`);
    try {
      await productsApi.bulkStatus(
        selectedProducts.map((p) => p.id),
        nextActive,
      );
      await refetch();
      setSelectedIds(new Set());
      toast.showSuccess(
        "Productos actualizados",
        `${selectedProducts.length} productos ${nextActive ? "activados" : "desactivados"}.`,
      );
    } catch (err) {
      toast.showError(
        "Error",
        getErrorMessage(err, "No se pudo actualizar el lote"),
      );
    } finally {
      setBulkProgress(null);
    }
  };

  const handleBulkPriceApply = async (
    deltaPercent: number,
    rounding: PriceRoundingStep,
  ) => {
    if (selectedProducts.length === 0) return;
    setBulkProgress(`0/${selectedProducts.length}`);
    try {
      if (rounding === 0) {
        setBulkProgress(
          `${selectedProducts.length}/${selectedProducts.length}`,
        );
        await productsApi.bulkPrice(
          selectedProducts.map((p) => p.id),
          "percent",
          deltaPercent,
        );
        await refetch();
        setSelectedIds(new Set());
        setShowPriceModal(false);
        toast.showSuccess(
          "Precios actualizados",
          `Se ajustó el precio de ${selectedProducts.length} productos.`,
        );
      } else {
        const BATCH_SIZE = 5;
        let completed = 0;
        let failedCount = 0;
        for (let i = 0; i < selectedProducts.length; i += BATCH_SIZE) {
          const batch = selectedProducts.slice(i, i + BATCH_SIZE);
          const results = await Promise.allSettled(
            batch.map((prod) => {
              const nextPrice = calculateAdjustedPrice(
                moneyToNumber(prod.price),
                deltaPercent,
                rounding,
              );
              return productsApi.update(prod.id, { price: nextPrice });
            }),
          );
          for (const result of results) {
            if (result.status === "rejected") failedCount++;
          }
          completed += batch.length;
          setBulkProgress(`${completed}/${selectedProducts.length}`);
        }
        await refetch();
        if (failedCount === selectedProducts.length) {
          throw new Error("No se pudieron actualizar los precios");
        }
        setSelectedIds(new Set());
        setShowPriceModal(false);
        if (failedCount > 0) {
          toast.showError(
            "Actualización parcial",
            `Se actualizaron ${selectedProducts.length - failedCount} de ${selectedProducts.length} productos.`,
          );
        } else {
          toast.showSuccess(
            "Precios actualizados",
            `Se ajustó el precio de ${selectedProducts.length} productos.`,
          );
        }
      }
    } catch (err) {
      toast.showError(
        "Error",
        getErrorMessage(err, "No se pudieron actualizar los precios"),
      );
    } finally {
      setBulkProgress(null);
    }
  };

  return {
    loading,
    error,
    refetch,
    canManage,
    lowStockThreshold,
    toast,
    activeTab,
    setActiveTab,
    searchTerm,
    setSearchTerm,
    chipFilter,
    setChipFilter,
    counts,
    filteredProducts,
    selectedIds,
    selectedProducts,
    allVisibleSelected,
    clearSelection: () => setSelectedIds(new Set()),
    toggleSelectProduct,
    toggleSelectAllProducts,
    showFormModal,
    editingProduct,
    openModal,
    closeModal,
    deleteConfirm,
    setDeleteConfirm,
    bulkActiveConfirm,
    setBulkActiveConfirm,
    updatingStockId,
    showPriceModal,
    setShowPriceModal,
    bulkProgress,
    handleDelete,
    handleQuickStock,
    handleExportProducts,
    handleExportCsv,
    handleBulkToggleActive,
    handleBulkPriceApply,
  };
}
