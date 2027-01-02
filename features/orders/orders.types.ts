import type {
  OrderStatus,
  PaymentMethod,
  ServiceOrderStatus,
} from "@/shared/types/orders.types";
import type { MoneyValue } from "@/shared/utils/money";

export type { OrderStatus, PaymentMethod, ServiceOrderStatus };

export interface ProductOrderCustomer {
  id: string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
}

export interface ProductOrder {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  customer?: ProductOrderCustomer | null;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  customerAddress: string | null;
  total: MoneyValue;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  isPaid: boolean;
  whatsappSent: boolean;
  items?: ProductOrderItem[];
  customFields?: Record<string, unknown> | null;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: MoneyValue;
  subtotal: MoneyValue;
  additionalInfo?: string | null;
}

export interface ProductOrderWithItems extends ProductOrder {
  items: ProductOrderItem[];
}

export interface ProductOrderItemInput {
  productId: string;
  quantity: number;
  additionalInfo?: string | null;
}

export interface CreateProductOrderInput {
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAddress?: string;
  paymentMethod: PaymentMethod;
  items: ProductOrderItemInput[];
}

export interface ServiceOrder {
  id: string;
  orderNumber: string;
  serviceId: string;
  serviceName: string;
  customerId?: string | null;
  customer?: ProductOrderCustomer | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  customerAddress: string | null;
  message: string | null;
  preferredDate: string | null;
  preferredTime: string | null;
  total: MoneyValue;
  paymentMethod: PaymentMethod | null;
  isPaid: boolean;
  status: ServiceOrderStatus;
  customFields?: Record<string, unknown> | null;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface UnifiedOrderBase {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string | null;
  total: number;
  status: OrderStatus;
  isPaid: boolean;
  createdAt: string;
}

export interface UnifiedProductOrder extends UnifiedOrderBase {
  type: "PRODUCT";
  originalOrder: ProductOrder;
  originalServiceOrder?: undefined;
}

export interface UnifiedServiceOrder extends UnifiedOrderBase {
  type: "SERVICE";
  originalOrder?: undefined;
  originalServiceOrder: ServiceOrder;
}

export type UnifiedOrder = UnifiedProductOrder | UnifiedServiceOrder;
