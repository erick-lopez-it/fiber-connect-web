export interface ReportStats {
  totalRevenue: number;
  paidRevenue: number;
  pendingRevenue: number;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  totalProducts: number;
  lowStockProducts: number;
  totalServices: number;
  averageOrderValue: number;
  completionRate: number;
  paymentRate: number;
}
