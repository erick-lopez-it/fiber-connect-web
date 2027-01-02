"use client";

import gsap from "gsap";
import { useLayoutEffect, useMemo, useRef } from "react";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

interface DashboardSparklineProps {
  data: number[];
  highlighted?: boolean;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
}

function buildSplinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  const tension = 0.16;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export default function DashboardSparkline({
  data,
  highlighted = false,
  stroke,
  strokeWidth = 1.9,
  className = "",
}: DashboardSparklineProps) {
  const pathRef = useRef<SVGPathElement>(null);

  const isWide = /\bw-full\b/.test(className);
  const hasWidth = /\bw-/.test(className);
  const hasHeight = /\bh-/.test(className);
  const vbW = isWide ? 220 : 76;
  const vbH = isWide ? 44 : 30;

  const { pathD, lastPt } = useMemo(() => {
    const values = data.length >= 2 ? data : [0, 0];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const isFlat = max === min;
    const span = max - min || 1;
    const padX = isWide ? 5 : 3;
    const padY = isWide ? 6 : 4;

    const pts = values.map((v, idx) => ({
      x: (idx / Math.max(1, values.length - 1)) * (vbW - padX * 2) + padX,
      y: isFlat ? vbH / 2 : vbH - padY - ((v - min) / span) * (vbH - padY * 2),
    }));

    return {
      pathD: buildSplinePath(pts),
      lastPt: pts[pts.length - 1],
    };
  }, [data, isWide, vbW, vbH]);

  useLayoutEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl || prefersReducedMotion()) return;
    pathEl.dataset.series = pathD;
    const length = pathEl.getTotalLength();
    const tween = gsap.fromTo(
      pathEl,
      { strokeDasharray: length, strokeDashoffset: length },
      {
        strokeDashoffset: 0,
        duration: 1.2,
        delay: 0.35,
        ease: "power2.inOut",
        clearProps: "strokeDasharray,strokeDashoffset",
      },
    );
    return () => {
      tween.kill();
    };
  }, [pathD]);

  const strokeColor =
    stroke ?? (highlighted ? "var(--t-primary)" : "currentColor");
  const sizeClasses =
    `${hasWidth ? "" : "w-19"} ${hasHeight ? "" : "h-7.5"}`.trim();

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className={`${sizeClasses} shrink-0 overflow-visible ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        ref={pathRef}
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={stroke || highlighted ? 1 : 0.82}
      />
      {lastPt && (
        <circle
          cx={lastPt.x}
          cy={lastPt.y}
          r={isWide ? "3" : "2.4"}
          fill={strokeColor}
          opacity={stroke || highlighted ? 1 : 0.9}
        />
      )}
    </svg>
  );
}
