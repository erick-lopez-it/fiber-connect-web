import {
  LOW_STOCK_THRESHOLD,
  MEDIUM_STOCK_THRESHOLD,
} from "@/shared/config/app.config";

const STOCK_WARNING_THRESHOLD = 60;

export interface StockStatus {
  color: string;
  bg: string;
  label: string;
  class: string;
  pillClass: string;
}

export const getStockStatus = (
  stock: number,
  lowStockThreshold = MEDIUM_STOCK_THRESHOLD,
): StockStatus => {
  const safeLow = Math.max(1, lowStockThreshold);
  const criticalThreshold = Math.max(
    1,
    Math.min(LOW_STOCK_THRESHOLD, Math.floor(safeLow / 2)),
  );
  const warningThreshold = Math.max(STOCK_WARNING_THRESHOLD, safeLow + 10);

  if (stock === 0) {
    return {
      color: "",
      bg: "stock-sin-stock",
      label: "Sin stock",
      class: "stock-sin-stock",
      pillClass: "t-pill-bad",
    };
  }
  if (stock < criticalThreshold) {
    return {
      color: "",
      bg: "stock-bajo",
      label: "Crítico",
      class: "stock-critico",
      pillClass: "t-pill-bad",
    };
  }
  if (stock < safeLow) {
    return {
      color: "",
      bg: "stock-bajo",
      label: "Bajo",
      class: "stock-bajo",
      pillClass: "t-pill-warn",
    };
  }
  if (stock < warningThreshold) {
    return {
      color: "",
      bg: "stock-en-stock",
      label: "Atención",
      class: "stock-atencion",
      pillClass: "t-pill-neutral",
    };
  }
  return {
    color: "",
    bg: "stock-en-stock",
    label: "En stock",
    class: "stock-en-stock",
    pillClass: "t-pill-good",
  };
};
