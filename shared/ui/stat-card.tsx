import type { ReactNode } from "react";
import type { IconType } from "react-icons";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: IconType;
  iconColor?: string;
  tone?: "cobalt" | "citron" | "neutral";
  children?: ReactNode;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  iconColor,
  children,
}: StatCardProps) {
  return (
    <div data-card className="t-card rounded-[22px] p-4 md:p-5 min-w-0">
      <div className="flex items-start justify-between gap-2.5 sm:gap-3 mb-2 min-w-0">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] sm:text-[12.5px] font-semibold text-(--t-muted) mb-1 truncate">
            {title}
          </p>
          <p className="text-[24px] md:text-[26px] font-semibold leading-[1.08] tracking-[-0.025em] text-(--t-text) tabular-nums truncate">
            {value}
          </p>
        </div>
        <div className="t-disc">
          <Icon className={`size-4 ${iconColor ?? ""}`} />
        </div>
      </div>
      {children}
    </div>
  );
}

interface StatRowProps {
  label: string;
  value: string | number;
  valueColor?: string;
}

export function StatRow({
  label,
  value,
  valueColor = "text-(--t-text,var(--primary))",
}: StatRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 text-[12.5px] sm:text-[13px] py-0.5 min-w-0">
      <span className="text-(--t-muted,var(--text-secondary)) truncate">
        {label}
      </span>
      <span className={`${valueColor} font-semibold tabular-nums shrink-0`}>
        {value}
      </span>
    </div>
  );
}
