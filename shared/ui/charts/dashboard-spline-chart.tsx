"use client";

import gsap from "gsap";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { formatCurrency } from "@/shared/utils/formatters";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

export interface DashboardSplinePoint {
  key: string;
  label: string;
  fullLabel: string;
  current: number;
  previous: number;
  count: number;
}

interface DashboardSplineChartProps {
  points: DashboardSplinePoint[];
  modeKey: string;
  valueType?: "currency" | "count";
  height?: number;
  title?: string;
  variant?: "default" | "deep";
}

function buildSmoothCurve(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  const tension = 0.16;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`;
  }
  if (value >= 1000) {
    const thousands = value / 1000;
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}K`;
  }
  return String(Math.round(value));
}

function formatAxisTick(
  value: number,
  valueType: "currency" | "count",
): string {
  const formatted = formatCompactNumber(value);
  return valueType === "currency" ? `$${formatted}` : formatted;
}

function computeNiceScale(rawMax: number): { max: number; step: number } {
  const target = rawMax * 1.12;
  const rawStep = target / 4;
  if (rawStep <= 0) return { max: 4, step: 1 };

  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  let niceNormalized: number;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 2.5) niceNormalized = 2.5;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;

  const step = Math.max(1, niceNormalized * magnitude);
  return { max: step * 4, step };
}

export default function DashboardSplineChart({
  points,
  modeKey,
  valueType = "currency",
  height = 232,
  title = "Evolución de actividad",
  variant = "default",
}: DashboardSplineChartProps) {
  const gradId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const prevRef = useRef<SVGPathElement>(null);
  const areaRef = useRef<SVGPathElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const vw = 680;
  const vh = height;
  const padL = 52;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = vw - padL - padR;
  const plotH = vh - padT - padB;

  const isDeep = variant === "deep";
  const strokeColor = isDeep ? "var(--t-side-accent)" : "var(--t-cobalt)";
  const gridStroke = isDeep ? "rgba(255, 255, 255, 0.12)" : "var(--t-line)";
  const axisFill = isDeep ? "var(--t-deep-muted)" : "var(--t-muted)";
  const activeAxisFill = isDeep ? "var(--t-deep-ink)" : "var(--t-text)";
  const prevStroke = isDeep ? "var(--t-accent-2)" : "var(--t-slate)";
  const dotFill = isDeep ? "var(--t-deep)" : "var(--t-card)";

  const {
    maxVal,
    isAllZero,
    hasPrevData,
    curPts,
    prevPts,
    curPath,
    prevPath,
    areaPath,
    ticks,
  } = useMemo(() => {
    const safePts =
      points.length > 0
        ? points
        : [
            {
              key: "empty-1",
              label: "—",
              fullLabel: "Sin datos",
              current: 0,
              previous: 0,
              count: 0,
            },
            {
              key: "empty-2",
              label: "—",
              fullLabel: "Sin datos",
              current: 0,
              previous: 0,
              count: 0,
            },
          ];

    const trueMax = Math.max(
      0,
      ...safePts.map((p) => Math.max(p.current, p.previous)),
    );
    const allZero = trueMax <= 0;
    const prevPresent = safePts.some((p) => p.previous > 0);
    const scale = allZero ? { max: 1, step: 0.25 } : computeNiceScale(trueMax);

    const toX = (idx: number) =>
      safePts.length === 1
        ? padL + plotW / 2
        : padL + (idx / (safePts.length - 1)) * plotW;
    const toY = (val: number) =>
      allZero
        ? padT + plotH
        : padT + plotH - Math.min(1, Math.max(0, val / scale.max)) * plotH;

    const cPts = safePts.map((p, idx) => ({
      x: toX(idx),
      y: toY(p.current),
    }));
    const pPts = safePts.map((p, idx) => ({
      x: toX(idx),
      y: toY(p.previous),
    }));

    const cPath = buildSmoothCurve(cPts);
    const pPath = prevPresent ? buildSmoothCurve(pPts) : "";
    const baseY = padT + plotH;
    const aPath =
      !allZero && cPts.length > 0
        ? `${cPath} L ${cPts[cPts.length - 1].x.toFixed(2)} ${baseY} L ${cPts[0].x.toFixed(2)} ${baseY} Z`
        : "";

    const seenLabels = new Set<string>();
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
      const y = padT + plotH * (1 - ratio);
      if (allZero) {
        return {
          ratio,
          y,
          dashed: ratio > 0,
          label: ratio === 0 ? formatAxisTick(0, valueType) : "",
        };
      }
      const rawLabel = formatAxisTick(scale.step * idx, valueType);
      const label = seenLabels.has(rawLabel) ? "" : rawLabel;
      if (label) seenLabels.add(label);
      return {
        ratio,
        y,
        dashed: false,
        label,
      };
    });

    return {
      maxVal: allZero ? 0 : scale.max,
      isAllZero: allZero,
      hasPrevData: prevPresent,
      curPts: cPts,
      prevPts: pPts,
      curPath: cPath,
      prevPath: pPath,
      areaPath: aPath,
      ticks: yTicks,
    };
  }, [points, plotW, plotH, valueType]);

  useLayoutEffect(() => {
    const lineEl = lineRef.current;
    const prevEl = prevRef.current;
    const areaEl = areaRef.current;
    if (!lineEl || prefersReducedMotion()) return;

    lineEl.dataset.mode = `${modeKey}-${maxVal}`;
    const len = lineEl.getTotalLength();

    const tl = gsap.timeline();
    tl.fromTo(
      lineEl,
      { strokeDasharray: len, strokeDashoffset: len },
      {
        strokeDashoffset: 0,
        duration: 1.1,
        ease: "power3.out",
        clearProps: "strokeDasharray,strokeDashoffset",
      },
      0,
    );

    if (prevEl) {
      tl.fromTo(
        prevEl,
        { opacity: 0 },
        { opacity: 0.72, duration: 0.7, ease: "power2.out" },
        0.15,
      );
    }

    if (areaEl) {
      tl.fromTo(
        areaEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.85, ease: "power2.out" },
        0.2,
      );
    }

    return () => {
      tl.kill();
    };
  }, [modeKey, maxVal]);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx < points.length ? hoveredIdx : null;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;
  const activeCoord = activeIdx !== null ? curPts[activeIdx] : null;
  const prevCoord =
    hasPrevData && activeIdx !== null ? prevPts[activeIdx] : null;

  const labelStep = points.length > 10 ? 2 : 1;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg || points.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * vw;
    if (relX < padL || relX > vw - padR) {
      setHoveredIdx(null);
      return;
    }
    const ratio = (relX - padL) / Math.max(1, plotW);
    const idx = Math.min(
      points.length - 1,
      Math.max(0, Math.round(ratio * (points.length - 1))),
    );
    setHoveredIdx(idx);
  };

  const handleFocus = () => {
    if (points.length === 0) return;
    setHoveredIdx((prev) => (prev === null ? 0 : prev));
  };

  const handleBlur = () => {
    setHoveredIdx(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (points.length === 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      setHoveredIdx((prev) =>
        prev === null ? 0 : Math.min(points.length - 1, prev + 1),
      );
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      setHoveredIdx((prev) =>
        prev === null ? points.length - 1 : Math.max(0, prev - 1),
      );
    } else if (e.key === "Home") {
      e.preventDefault();
      setHoveredIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setHoveredIdx(points.length - 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setHoveredIdx(null);
    }
  };

  const activeValueText = activePoint
    ? `${activePoint.fullLabel}: Actual ${
        valueType === "currency"
          ? formatCurrency(activePoint.current)
          : `${activePoint.current} órdenes`
      }${
        hasPrevData
          ? `, Anterior ${
              valueType === "currency"
                ? formatCurrency(activePoint.previous)
                : `${activePoint.previous} órdenes`
            }`
          : ""
      }`
    : undefined;

  return (
    <div
      role="slider"
      tabIndex={points.length > 0 ? 0 : undefined}
      aria-label={title}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, points.length - 1)}
      aria-valuenow={activeIdx ?? 0}
      aria-valuetext={activeValueText}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className="relative w-full select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--t-primary)"
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${vw} ${vh}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={title}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <title>{title}</title>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="65%" stopColor={strokeColor} stopOpacity="0.06" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t.ratio}>
            <line
              x1={padL}
              x2={vw - padR}
              y1={t.y}
              y2={t.y}
              stroke={gridStroke}
              strokeWidth="1"
              strokeDasharray={t.dashed ? "3 5" : undefined}
              opacity={t.dashed ? 0.65 : 1}
            />
            {t.label && (
              <text
                x={padL - 10}
                y={t.y + 4}
                textAnchor="end"
                fill={axisFill}
                fontSize="11"
                fontWeight="500"
              >
                {t.label}
              </text>
            )}
          </g>
        ))}

        {areaPath && (
          <path ref={areaRef} d={areaPath} fill={`url(#${gradId})`} />
        )}

        {prevPath && (
          <path
            ref={prevRef}
            d={prevPath}
            fill="none"
            stroke={prevStroke}
            strokeWidth="1.6"
            strokeDasharray="4 5"
            opacity="0.72"
          />
        )}

        {curPath && (
          <path
            ref={lineRef}
            d={curPath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAllZero ? "1.8" : "2.4"}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isAllZero ? 0.65 : 1}
          />
        )}

        {points.map((pt, idx) => {
          if (idx % labelStep !== 0 && idx !== points.length - 1) return null;
          const x = curPts[idx]?.x ?? padL;
          return (
            <text
              key={pt.key}
              x={x}
              y={vh - 8}
              textAnchor="middle"
              fill={idx === activeIdx ? activeAxisFill : axisFill}
              fontSize="11"
              fontWeight={idx === activeIdx ? "700" : "500"}
            >
              {pt.label}
            </text>
          );
        })}

        {activeCoord && (
          <g pointerEvents="none">
            <line
              x1={activeCoord.x}
              x2={activeCoord.x}
              y1={padT}
              y2={padT + plotH}
              stroke="var(--t-line-2)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            {prevCoord && (
              <circle
                cx={prevCoord.x}
                cy={prevCoord.y}
                r="3.5"
                fill={dotFill}
                stroke={prevStroke}
                strokeWidth="2"
              />
            )}
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="9"
              fill={strokeColor}
              opacity="0.18"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="4.8"
              fill={dotFill}
              stroke={strokeColor}
              strokeWidth="2.4"
            />
          </g>
        )}
      </svg>

      {activePoint && activeCoord && (
        <div
          className="t-charttip absolute top-2 z-20 min-w-41"
          style={{
            left: `clamp(8px, calc(${(activeCoord.x / vw) * 100}% - 82px), calc(100% - 172px))`,
          }}
        >
          <p className="font-semibold text-[11.5px] text-white/75 mb-1">
            {activePoint.fullLabel}
          </p>
          <div className="flex items-center justify-between gap-3">
            <span className="text-white/70">Actual</span>
            <span className="font-semibold text-white">
              {valueType === "currency"
                ? formatCurrency(activePoint.current)
                : `${activePoint.current} órd.`}
            </span>
          </div>
          {hasPrevData && (
            <div className="flex items-center justify-between gap-3 mt-0.5">
              <span className="text-white/60">Anterior</span>
              <span className="font-medium text-white/80">
                {valueType === "currency"
                  ? formatCurrency(activePoint.previous)
                  : `${activePoint.previous} órd.`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
