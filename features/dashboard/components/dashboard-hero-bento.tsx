"use client";

import gsap from "gsap";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import {
  FiArrowUpRight,
  FiBarChart2,
  FiCheckCircle,
  FiPlus,
  FiShoppingBag,
  FiTrendingUp,
} from "react-icons/fi";
import DashboardSparkline from "@/shared/ui/charts/dashboard-sparkline";
import {
  AnimatedCounter,
  SplitHeadline,
} from "@/shared/ui/dashboard-animated-text";
import { formatCurrency } from "@/shared/utils/formatters";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";
import type { DashboardStats } from "../dashboard.types";

export function formatHeroDate(date: Date = new Date()): string {
  const formatted = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
  const cleaned = formatted.replace(",", "");
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

interface DashboardPageHeaderProps {
  stats: DashboardStats;
  totalPendingAll: number;
}

export function DashboardPageHeader({
  stats,
  totalPendingAll,
}: DashboardPageHeaderProps) {
  return (
    <header className="fc-phead">
      <div className="fc-phead-text">
        <SplitHeadline
          text="Resumen"
          className="text-[22px] min-[761px]:text-[clamp(28px,2.6vw,36px)] font-semibold leading-[1.06] tracking-[-0.025em] text-(--t-text)"
        />
        <p className="mt-1.5 max-w-[70ch] text-[13.5px] sm:text-[14px] text-(--t-muted)">
          {totalPendingAll} órdenes pendientes · {stats.outOfStockProducts} sin
          stock · {formatCurrency(stats.pendingRevenue)} por cobrar
        </p>
      </div>

      <div className="fc-phead-actions">
        <span className="fc-phead-date">{formatHeroDate()}</span>
        <Link href="/dashboard/reports" className="t-btn">
          <FiBarChart2 className="size-4 shrink-0" />
          <span>Ver reportes</span>
        </Link>
        <Link href="/dashboard/orders?view=bench" className="t-btn-primary">
          <FiPlus className="size-4 shrink-0" />
          <span>Tablero de órdenes</span>
        </Link>
      </div>
    </header>
  );
}

interface DashboardRevenueAccentCardProps {
  stats: DashboardStats;
  paidPercent: number;
  sparklineRevenue: number[];
}

export function DashboardRevenueAccentCard({
  stats,
  paidPercent,
  sparklineRevenue,
}: DashboardRevenueAccentCardProps) {
  const ordersLabel = stats.totalOrders === 1 ? "orden" : "órdenes";

  return (
    <Link
      href="/dashboard/reports"
      data-card
      data-lift
      className="t-card-accent rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-4 min-w-0"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiTrendingUp className="size-4" />
          </span>
          <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
            Ingresos totales
          </h2>
        </div>
        <span className="text-[13px] font-semibold text-(--t-muted) shrink-0">
          14 días
        </span>
      </div>

      <div className="w-full py-1 text-(--t-on-side-accent)">
        <DashboardSparkline
          data={sparklineRevenue}
          stroke="currentColor"
          strokeWidth={2.4}
          className="w-full h-16 min-[1800px]:h-20"
        />
      </div>

      <div className="flex items-end justify-between gap-3 min-w-0">
        <AnimatedCounter
          value={stats.totalRevenue}
          formatter={(v) => formatCurrency(Math.round(v))}
          className="text-[34px] sm:text-[38px] min-[1800px]:text-[46px] font-semibold leading-none tracking-[-0.025em] text-(--t-text) truncate"
        />
        <div className="text-right shrink-0 leading-tight space-y-0.5">
          <p className="text-[13.5px] min-[1800px]:text-[14.5px] font-semibold text-(--t-text) whitespace-nowrap">
            Cobrado {paidPercent}%
          </p>
          <p className="text-[12.5px] min-[1800px]:text-[13.5px] font-medium text-(--t-muted) whitespace-nowrap">
            {stats.totalOrders} {ordersLabel}
          </p>
        </div>
      </div>
    </Link>
  );
}

interface DashboardCollectionsRingCardProps {
  stats: DashboardStats;
  paidPercent: number;
  loading: boolean;
}

export function DashboardCollectionsRingCard({
  stats,
  paidPercent,
  loading,
}: DashboardCollectionsRingCardProps) {
  const donutRef = useRef<SVGCircleElement>(null);

  useLayoutEffect(() => {
    const circle = donutRef.current;
    if (!circle || loading) return;
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(100, paidPercent));
    const targetOffset = circumference * (1 - clamped / 100);

    if (clamped <= 0 || prefersReducedMotion()) {
      circle.style.strokeDasharray = `${circumference}`;
      circle.style.strokeDashoffset = `${targetOffset}`;
      return;
    }

    const tween = gsap.fromTo(
      circle,
      { strokeDasharray: circumference, strokeDashoffset: circumference },
      {
        strokeDashoffset: targetOffset,
        duration: 1.25,
        delay: 0.25,
        ease: "power3.inOut",
      },
    );

    return () => {
      tween.kill();
    };
  }, [paidPercent, loading]);

  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-4 min-w-0"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiCheckCircle className="size-4" />
          </span>
          <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
            Cobros confirmados
          </h2>
        </div>
        <Link
          href="/dashboard/reports"
          aria-label="Ver detalle de cobros"
          className="size-9 rounded-full bg-(--t-card-2) flex items-center justify-center text-(--t-text) shrink-0 transition-colors hover:bg-(--t-hover)"
        >
          <FiArrowUpRight className="size-4" />
        </Link>
      </div>

      <div className="flex items-center justify-center py-1">
        <div className="relative flex items-center justify-center size-44 min-[1800px]:size-52 shrink-0">
          <svg
            viewBox="0 0 144 144"
            className="-rotate-90 size-full"
            aria-hidden="true"
          >
            <circle
              cx="72"
              cy="72"
              r="67"
              fill="none"
              stroke="var(--t-line)"
              strokeWidth="1"
              strokeDasharray="2 5"
            />
            <circle
              cx="72"
              cy="72"
              r="56"
              fill="none"
              stroke="var(--t-card-2)"
              strokeWidth="12"
            />
            <circle
              ref={donutRef}
              cx="72"
              cy="72"
              r="56"
              fill="none"
              stroke="var(--t-side-accent)"
              strokeWidth="12"
              strokeLinecap="round"
              opacity={paidPercent > 0 ? 1 : 0}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <AnimatedCounter
              value={paidPercent}
              formatter={(v) => `${Math.round(v)}%`}
              className="text-[36px] min-[1800px]:text-[44px] font-semibold leading-none tracking-[-0.025em] text-(--t-text)"
            />
            <span className="mt-1 text-[13.5px] min-[1800px]:text-[14.5px] font-medium text-(--t-muted)">
              Cobrado
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-(--t-line)">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <i className="t-tick h-3!" aria-hidden="true" />
            <span className="text-[12.5px] min-[1800px]:text-[13.5px] font-medium text-(--t-muted) truncate">
              Cobrado
            </span>
          </div>
          <p className="mt-1 text-[15.5px] min-[1800px]:text-[18px] font-semibold tracking-[-0.015em] text-(--t-text) tabular-nums">
            {formatCurrency(stats.paidRevenue)}
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <i className="t-tick t-tick-2 h-3!" aria-hidden="true" />
            <span className="text-[12.5px] min-[1800px]:text-[13.5px] font-medium text-(--t-muted) truncate">
              Pendiente
            </span>
          </div>
          <p className="mt-1 text-[15.5px] min-[1800px]:text-[18px] font-semibold tracking-[-0.015em] text-(--t-text) tabular-nums">
            {formatCurrency(stats.pendingRevenue)}
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <i className="t-tick t-tick-ink h-3!" aria-hidden="true" />
            <span className="text-[12.5px] min-[1800px]:text-[13.5px] font-medium text-(--t-muted) truncate">
              Total
            </span>
          </div>
          <p className="mt-1 text-[15.5px] min-[1800px]:text-[18px] font-semibold tracking-[-0.015em] text-(--t-text) tabular-nums">
            {formatCurrency(stats.totalRevenue)}
          </p>
        </div>
      </div>
    </div>
  );
}

interface DashboardActiveOrdersCardProps {
  stats: DashboardStats;
  totalPendingAll: number;
  sparklineOrders: number[];
}

export function DashboardActiveOrdersCard({
  stats,
  totalPendingAll,
  sparklineOrders,
}: DashboardActiveOrdersCardProps) {
  const activeOrdersCount = totalPendingAll + stats.processingOrders;

  return (
    <div
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 flex flex-col justify-between gap-4 min-w-0 md:col-span-2 xl:col-span-1"
    >
      <div className="t-chead justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="t-disc">
            <FiShoppingBag className="size-4" />
          </span>
          <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
            Órdenes activas
          </h2>
        </div>
        <Link
          href="/dashboard/orders"
          aria-label="Ver todas las órdenes"
          className="size-9 rounded-full bg-(--t-card-2) flex items-center justify-center text-(--t-text) shrink-0 transition-colors hover:bg-(--t-hover)"
        >
          <FiArrowUpRight className="size-4" />
        </Link>
      </div>

      <div className="flex items-end justify-between gap-4 py-3 min-w-0">
        <div className="min-w-0">
          <AnimatedCounter
            value={activeOrdersCount}
            className="block text-[44px] min-[1800px]:text-[54px] font-semibold leading-none tracking-[-0.03em] text-(--t-text)"
          />
          <p className="mt-1.5 text-[13.5px] min-[1800px]:text-[14.5px] font-medium text-(--t-muted)">
            Pendientes y en curso
          </p>
        </div>
        <div className="w-36 sm:w-44 min-[1800px]:w-56 shrink-0 text-(--t-text)">
          <DashboardSparkline
            data={sparklineOrders}
            highlighted
            strokeWidth={2}
            className="w-full h-14 min-[1800px]:h-16"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-(--t-line)">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <i className="t-tick h-3!" aria-hidden="true" />
            <span className="text-[12.5px] min-[1800px]:text-[13.5px] font-medium text-(--t-muted) truncate">
              Pendientes
            </span>
          </div>
          <p className="mt-1 text-[15.5px] min-[1800px]:text-[18px] font-semibold tracking-[-0.015em] text-(--t-text) tabular-nums">
            {totalPendingAll}
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <i className="t-tick t-tick-2 h-3!" aria-hidden="true" />
            <span className="text-[12.5px] min-[1800px]:text-[13.5px] font-medium text-(--t-muted) truncate">
              Completadas
            </span>
          </div>
          <p className="mt-1 text-[15.5px] min-[1800px]:text-[18px] font-semibold tracking-[-0.015em] text-(--t-text) tabular-nums">
            {stats.completedOrders}
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <i className="t-tick t-tick-ink h-3!" aria-hidden="true" />
            <span className="text-[12.5px] min-[1800px]:text-[13.5px] font-medium text-(--t-muted) truncate">
              Ticket prom.
            </span>
          </div>
          <p className="mt-1 text-[15.5px] min-[1800px]:text-[18px] font-semibold tracking-[-0.015em] text-(--t-text) tabular-nums">
            {formatCurrency(Math.round(stats.averageOrderValue))}
          </p>
        </div>
      </div>
    </div>
  );
}
