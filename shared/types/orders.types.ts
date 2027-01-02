export type OrderStatus =
  "PENDING" | "CONFIRMED" | "PROCESSING" | "COMPLETED" | "CANCELLED";

export type ServiceOrderStatus = OrderStatus;

export type PaymentMethod =
  "TRANSFERENCIA" | "TARJETA_CREDITO" | "TARJETA_DEBITO" | "EFECTIVO";
