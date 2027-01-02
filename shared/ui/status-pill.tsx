import type { ReactNode } from "react";

export type StatusTone = "good" | "warn" | "bad" | "primary" | "neutral";
export type StatusPillSize = "sm" | "md";

const TONE_CLASS: Record<StatusTone, string> = {
  good: "t-pill-good",
  warn: "t-pill-warn",
  bad: "t-pill-bad",
  primary: "t-pill-primary",
  neutral: "t-pill-neutral",
};

export interface StatusPillProps {
  tone?: StatusTone;
  dot?: boolean;
  size?: StatusPillSize;
  className?: string;
  children: ReactNode;
}

export function StatusPill({
  tone = "neutral",
  dot = false,
  size = "md",
  className = "",
  children,
}: StatusPillProps) {
  const sizeClass = size === "sm" ? "h-5! px-2! text-[11px]!" : "";
  const classes = [
    "t-pill",
    dot ? "t-pill-dot" : "",
    TONE_CLASS[tone],
    sizeClass,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <span className={classes}>{children}</span>;
}

export default StatusPill;
