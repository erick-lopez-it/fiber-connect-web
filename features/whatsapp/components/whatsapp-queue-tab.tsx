"use client";

import type { ReactNode } from "react";
import {
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiSend,
  FiShoppingBag,
  FiTool,
} from "react-icons/fi";
import type { CustomerSummary } from "@/features/customers/customers.utils";
import type {
  ProductOrder,
  ServiceOrder,
} from "@/features/orders/orders.types";
import { formatCurrency } from "@/shared/utils/formatters";
import { moneyToNumber } from "@/shared/utils/money";
import { renderWhatsAppTemplate } from "@/shared/utils/whatsapp-templates";
import type {
  WhatsAppLaunchPayload,
  WhatsAppTemplateItem,
} from "../whatsapp.utils";

interface WhatsAppQueueTabProps {
  templates: WhatsAppTemplateItem[];
  companyBrandName: string;
  pendingProductQueue: ProductOrder[];
  activeServiceVisits: ServiceOrder[];
  pendingDebtCustomers: CustomerSummary[];
  markingOrderId: string | null;
  onMarkOrderSent: (orderId: string) => void;
  onLaunchWhatsApp: (payload: WhatsAppLaunchPayload) => void;
}

interface QueueColumnProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  count: number;
  accentWhenNonZero?: boolean;
  emptyText: string;
  children: ReactNode;
}

function QueueColumn(props: QueueColumnProps) {
  return (
    <section
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 min-w-0 xl:col-span-4 flex flex-col gap-3"
    >
      <div className="t-chead">
        <span className="t-disc" aria-hidden="true">
          {props.icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
            {props.title}
          </h2>
          <p className="text-[12px] text-(--t-muted) truncate">
            {props.subtitle}
          </p>
        </div>
        <span
          className={`t-badge tabular-nums ${
            props.count > 0 && props.accentWhenNonZero ? "t-badge-accent" : ""
          }`}
        >
          {props.count}
        </span>
      </div>

      {props.count === 0 ? (
        <p className="py-10 text-center text-[13px] text-(--t-muted)">
          {props.emptyText}
        </p>
      ) : (
        <div className="min-w-0">{props.children}</div>
      )}
    </section>
  );
}

export function WhatsAppQueueTab({
  templates,
  companyBrandName,
  pendingProductQueue,
  activeServiceVisits,
  pendingDebtCustomers,
  markingOrderId,
  onMarkOrderSent,
  onLaunchWhatsApp,
}: WhatsAppQueueTabProps) {
  const sendWithSystemTemplate = (
    systemKey: NonNullable<WhatsAppTemplateItem["systemKey"]>,
    fallbackName: string,
    customerName: string,
    phone: string | null | undefined,
    vars: Record<string, string>,
  ) => {
    const tpl =
      templates.find((t) => t.systemKey === systemKey) ?? templates[0];
    onLaunchWhatsApp({
      templateId: tpl?.id ?? `sys-${systemKey}`,
      templateName: tpl?.name ?? fallbackName,
      customerName,
      phone,
      message: tpl ? renderWhatsAppTemplate(tpl.body, vars) : "",
    });
  };

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-12 items-start">
      <QueueColumn
        icon={<FiShoppingBag className="size-4" />}
        title="Pedidos sin confirmar"
        subtitle="Órdenes de productos sin WhatsApp enviado"
        count={pendingProductQueue.length}
        accentWhenNonZero
        emptyText="No hay pedidos pendientes de confirmación"
      >
        {pendingProductQueue.slice(0, 10).map((order) => {
          const totalText = formatCurrency(moneyToNumber(order.total));
          return (
            <div
              key={order.id}
              className="t-drow flex-col! items-stretch! gap-2.5"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="t-tick mt-0.5" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                    #{order.orderNumber} · {order.customerName}
                  </p>
                  <p className="text-[12px] text-(--t-muted) truncate tabular-nums">
                    {order.customerPhone || "Sin celular"} · {totalText}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pl-3.5">
                <button
                  type="button"
                  onClick={() =>
                    sendWithSystemTemplate(
                      "orderConfirm",
                      "Confirmación",
                      order.customerName,
                      order.customerPhone,
                      {
                        cliente: order.customerName,
                        orden: `#${order.orderNumber}`,
                        total: totalText,
                        empresa: companyBrandName,
                      },
                    )
                  }
                  className="t-btn-primary t-btn-sm"
                >
                  <FiSend className="size-3.5" />
                  Enviar
                </button>
                <button
                  type="button"
                  disabled={markingOrderId === order.id}
                  onClick={() => onMarkOrderSent(order.id)}
                  className="t-btn-sm disabled:opacity-50"
                >
                  <FiCheckCircle className="size-3.5" />
                  Marcar enviado
                </button>
              </div>
            </div>
          );
        })}
      </QueueColumn>

      <QueueColumn
        icon={<FiTool className="size-4" />}
        title="Visitas técnicas activas"
        subtitle="Avisar técnico en camino o confirmar horario"
        count={activeServiceVisits.length}
        emptyText="No hay visitas pendientes"
      >
        {activeServiceVisits.slice(0, 10).map((svc) => (
          <div key={svc.id} className="t-drow flex-col! items-stretch! gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="t-tick t-tick-ink mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                  {svc.serviceName} · {svc.customerName}
                </p>
                <p className="text-[12px] text-(--t-muted) inline-flex items-center gap-1.5 max-w-full truncate">
                  <FiClock className="size-3 shrink-0" />
                  <span className="truncate">
                    {svc.preferredDate || "Sin fecha"} {svc.preferredTime || ""}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pl-3.5">
              <button
                type="button"
                onClick={() =>
                  sendWithSystemTemplate(
                    "techOnWay",
                    "Técnico en camino",
                    svc.customerName,
                    svc.customerPhone,
                    {
                      cliente: svc.customerName,
                      orden: `#${svc.orderNumber}`,
                      servicio: svc.serviceName,
                      fecha: svc.preferredDate ?? "fecha a confirmar",
                      hora: svc.preferredTime ?? "horario a coordinar",
                      empresa: companyBrandName,
                    },
                  )
                }
                className="t-btn-primary t-btn-sm"
              >
                <FiSend className="size-3.5" />
                Avisar técnico
              </button>
            </div>
          </div>
        ))}
      </QueueColumn>

      <QueueColumn
        icon={<FiCreditCard className="size-4" />}
        title="Recordatorios de cobro"
        subtitle="Clientes con saldo pendiente y celular registrado"
        count={pendingDebtCustomers.length}
        emptyText="No hay saldos pendientes por cobrar"
      >
        {pendingDebtCustomers.slice(0, 10).map((c) => {
          const latest = c.orders[0];
          const balanceText = formatCurrency(c.pendingAmount);
          return (
            <div
              key={c.key}
              className="t-drow flex-col! items-stretch! gap-2.5"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  className="t-tick t-tick-muted mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                    {c.name}
                  </p>
                  <p className="text-[12px] text-(--t-muted) tabular-nums">
                    Saldo pendiente:{" "}
                    <span className="font-semibold text-(--t-text)">
                      {balanceText}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pl-3.5">
                <button
                  type="button"
                  onClick={() =>
                    sendWithSystemTemplate(
                      "paymentReminder",
                      "Recordatorio de saldo",
                      c.name,
                      c.phone,
                      {
                        cliente: c.name,
                        orden: latest ? `#${latest.orderNumber}` : "",
                        total: balanceText,
                        empresa: companyBrandName,
                      },
                    )
                  }
                  className="t-btn-sm"
                >
                  <FiSend className="size-3.5" />
                  Enviar recordatorio
                </button>
              </div>
            </div>
          );
        })}
      </QueueColumn>
    </div>
  );
}
