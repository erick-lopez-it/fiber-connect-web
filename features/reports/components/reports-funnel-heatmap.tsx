"use client";

import gsap from "gsap";
import { useLayoutEffect, useMemo, useRef } from "react";
import { FiCalendar, FiFilter } from "react-icons/fi";
import type { ReportPeriod } from "@/features/reports/hooks/use-reports";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;
const HOUR_SLOTS = [
  "0h",
  "3h",
  "6h",
  "9h",
  "12h",
  "15h",
  "18h",
  "21h",
] as const;

export interface FunnelOrderInput {
  createdAt: string;
  status: string;
  isPaid: boolean;
}

export interface ReportsFunnelHeatmapProps {
  orders: FunnelOrderInput[];
  totalOrders: number;
  paymentRate: number;
  period: ReportPeriod;
}

export function ReportsFunnelHeatmap({
  orders,
  totalOrders,
  paymentRate,
  period,
}: ReportsFunnelHeatmapProps) {
  const heatRef = useRef<HTMLDivElement>(null);

  const { heatmapGrid, maxHeat } = useMemo(() => {
    const grid = Array.from({ length: 7 }, () => new Array<number>(8).fill(0));
    for (const o of orders) {
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const dayIdx = (d.getDay() + 6) % 7;
      const slotIdx = Math.min(7, Math.floor(d.getHours() / 3));
      grid[dayIdx][slotIdx] += 1;
    }
    return { heatmapGrid: grid, maxHeat: Math.max(1, ...grid.flat()) };
  }, [orders]);

  useLayoutEffect(() => {
    const el = heatRef.current;
    if (!el || prefersReducedMotion()) return;
    el.dataset.period = period;
    const cells = el.querySelectorAll<HTMLElement>("[data-heat-cell]");
    if (cells.length === 0) return;

    const tween = gsap.fromTo(
      cells,
      { scale: 0, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.55,
        ease: "back.out(2.2)",
        stagger: { each: 0.012, grid: [7, 8], from: "start" },
      },
    );

    return () => {
      tween.kill();
    };
  }, [period]);

  const totalFunnel = Math.max(orders.length, totalOrders);
  const completedFunnel = orders.filter((o) => o.status === "COMPLETED").length;
  const paidFunnel = orders.filter(
    (o) => o.isPaid && o.status !== "CANCELLED",
  ).length;

  const funnelSteps = [
    { label: "Órdenes totales", count: totalFunnel, isFinal: false },
    {
      label: "Completadas",
      count: Math.min(completedFunnel, totalFunnel),
      isFinal: false,
    },
    {
      label: "Pagadas",
      count: Math.min(paidFunnel, totalFunnel),
      isFinal: true,
    },
  ];
  const maxFunnel = Math.max(1, funnelSteps[0].count);

  return (
    <section className="grid grid-cols-1 gap-3 xl:grid-cols-12">
      <div
        data-card
        className="xl:col-span-5 t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-4 min-w-0"
      >
        <div className="t-chead justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="t-disc">
              <FiFilter className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
                Embudo de órdenes
              </h2>
              <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
                De orden ingresada a cobro confirmado
              </p>
            </div>
          </div>
          <span className="text-[22px] font-semibold tracking-[-0.02em] text-(--t-text) tabular-nums shrink-0">
            {paymentRate.toFixed(1)}%
          </span>
        </div>

        <div className="space-y-3">
          {funnelSteps.map((step) => {
            const pct = Math.max(
              6,
              Math.round(Math.sqrt(step.count / maxFunnel) * 100),
            );
            return (
              <div
                key={step.label}
                className="grid grid-cols-[88px_1fr_40px] sm:grid-cols-[120px_1fr_52px] items-center gap-3"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <i
                    className={`t-tick h-3! shrink-0 ${step.isFinal ? "" : "t-tick-muted"}`}
                    aria-hidden="true"
                  />
                  <span className="text-[13px] font-semibold text-(--t-text) truncate">
                    {step.label}
                  </span>
                </span>
                <div className="t-rank-bar h-7! rounded-[9px]! bg-(--t-card-2)!">
                  <i
                    className="rounded-[9px]! transition-all duration-500"
                    style={{
                      width: `${step.count === 0 ? 0 : pct}%`,
                      backgroundColor: step.isFinal
                        ? "var(--t-text)"
                        : "var(--t-slate)",
                    }}
                  />
                </div>
                <span className="text-[13px] font-semibold text-(--t-text) text-right tabular-nums">
                  {step.count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div
        data-card
        className="xl:col-span-7 t-card rounded-[22px] p-4 md:p-5 flex flex-col gap-4 min-w-0"
      >
        <div className="t-chead gap-2.5">
          <span className="t-disc">
            <FiCalendar className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-tight text-(--t-text) truncate">
              Actividad por día y horario
            </h2>
            <p className="text-[12px] text-(--t-muted) mt-0.5 truncate">
              Órdenes según día de la semana y franja horaria
            </p>
          </div>
        </div>

        <div ref={heatRef} className="overflow-x-auto">
          <div className="min-w-105 space-y-1.5">
            <div className="grid grid-cols-[40px_repeat(8,minmax(0,1fr))] gap-1.5 text-[11px] font-semibold text-(--t-muted) text-center">
              <span />
              {HOUR_SLOTS.map((slot) => (
                <span key={slot}>{slot}</span>
              ))}
            </div>

            {WEEKDAYS.map((day, dIdx) => (
              <div
                key={day}
                className="grid grid-cols-[40px_repeat(8,minmax(0,1fr))] gap-1.5 items-center"
              >
                <span className="text-[11.5px] font-semibold text-(--t-muted)">
                  {day}
                </span>
                {HOUR_SLOTS.map((slot, sIdx) => {
                  const count = heatmapGrid[dIdx][sIdx];
                  const ratio = count / maxHeat;
                  const pct = count === 0 ? 0 : Math.round(18 + ratio * 82);
                  return (
                    <div
                      key={`${day}-${slot}`}
                      data-heat-cell
                      title={`${day} ${slot}: ${count} órdenes`}
                      className="h-6 rounded-md"
                      style={{
                        backgroundColor:
                          count === 0
                            ? "var(--t-well)"
                            : `color-mix(in oklab, var(--t-text) ${pct}%, var(--t-well))`,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
