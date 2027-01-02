import type { Metadata } from "next";
import { OrderTracker } from "@/features/orders/components/order-tracker";

export const metadata: Metadata = {
  title: "Seguimiento de Pedidos y Servicios",
  description:
    "Consultá en tiempo real el estado de tu pedido de equipamiento o solicitud de servicio técnico en Fiber Connect.",
  alternates: { canonical: "/seguimiento" },
  openGraph: {
    title: "Seguimiento de Pedidos y Servicios | Fiber Connect",
    description:
      "Consultá en tiempo real el estado de tu pedido de equipamiento o solicitud de servicio técnico en Fiber Connect.",
    url: "/seguimiento",
    type: "website",
  },
};

export default function SeguimientoPage() {
  return (
    <div className="pt-28 sm:pt-32 pb-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto min-h-[75vh]">
      <header className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-(--text)">
          Seguimiento de pedido
        </h1>
        <p className="mt-2 text-(--text-secondary)">
          Ingresá tu número de orden y el teléfono con el que realizaste la
          solicitud para ver el estado actualizado.
        </p>
      </header>
      <OrderTracker />
    </div>
  );
}
