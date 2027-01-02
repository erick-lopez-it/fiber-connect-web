"use client";

import gsap from "gsap";
import { useLayoutEffect, useRef, useState } from "react";
import { formatCurrency } from "@/shared/utils/formatters";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

export interface DashboardBarItem {
  key: string;
  label: string;
  value: number;
  count: number;
}

interface DashboardBarChartProps {
  items: DashboardBarItem[];
  modeKey: string;
  valueType?: "currency" | "count";
}

const BAR_COLORS = [
  "var(--t-amber)",
  "var(--t-sky)",
  "var(--t-cobalt)",
  "var(--t-teal)",
] as const;

export default function DashboardBarChart({
  items,
  modeKey,
  valueType = "currency",
}: DashboardBarChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(0, ...items.map((i) => i.value));

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el || prefersReducedMotion()) return;

    el.dataset.mode = modeKey;
    const bars = el.querySelectorAll("[data-tbar]");
    if (bars.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bars,
        { scaleY: 0, transformOrigin: "bottom center" },
        {
          scaleY: 1,
          duration: 0.95,
          delay: 0.15,
          stagger: 0.06,
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    }, el);

    return () => ctx.revert();
  }, [modeKey]);

  const formatShort = (v: number) => {
    if (valueType === "count") return String(Math.round(v));
    if (v >= 1_000_000) {
      const m = v / 1_000_000;
      return `$${Number.isInteger(m) ? m : m.toFixed(1)}M`;
    }
    if (v >= 1000) {
      const k = v / 1000;
      return `$${Number.isInteger(k) ? k : k.toFixed(1)}K`;
    }
    return formatCurrency(v);
  };

  return (
    <div ref={wrapRef} className="w-full pt-5">
      <div className="grid grid-cols-4 gap-3 items-end h-45 px-2">
        {items.map((item, idx) => {
          const hasValue = item.value > 0 && maxVal > 0;
          const pct = hasValue
            ? Math.max(10, Math.round((item.value / maxVal) * 100))
            : 0;
          const isHovered = hoveredIdx === idx;
          const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;

          return (
            <button
              key={item.key}
              type="button"
              className="group flex flex-col items-center justify-end h-full gap-2 bg-transparent border-0 p-0 text-left cursor-default"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
            >
              <span
                className={`text-[11.5px] font-semibold transition-opacity duration-150 ${
                  isHovered
                    ? "opacity-100 text-(--t-text)"
                    : "opacity-0 text-(--t-muted) group-hover:opacity-100"
                }`}
              >
                {formatShort(item.value)}
              </span>

              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  data-tbar
                  className="w-full max-w-9.5 rounded-[9px] transition-opacity duration-200"
                  style={{
                    height: hasValue ? `${pct}%` : "6px",
                    backgroundColor: hasValue
                      ? BAR_COLORS[idx % BAR_COLORS.length]
                      : "var(--t-card-3)",
                    opacity: isDimmed ? 0.42 : 1,
                  }}
                />
              </div>

              <span className="text-[11.5px] font-medium text-(--t-muted) text-center truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
