"use client";

import gsap from "gsap";
import {
  type KeyboardEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from "react";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

export interface DashboardTabItem<T extends string> {
  id: T;
  label: string;
  badge?: number | ReactNode;
}

interface DashboardTabsProps<T extends string> {
  tabs: readonly DashboardTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
}

export function DashboardTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  ariaLabel = "Secciones",
}: DashboardTabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<Map<T, HTMLButtonElement>>(new Map());

  useLayoutEffect(() => {
    const listEl = listRef.current;
    const barEl = barRef.current;
    const activeBtn = tabRefs.current.get(activeId);
    if (!listEl || !barEl || !activeBtn) return;

    barEl.dataset.count = String(tabs.length);
    const x = activeBtn.offsetLeft;
    const width = activeBtn.offsetWidth;

    if (prefersReducedMotion()) {
      gsap.set(barEl, { x, width });
    } else {
      gsap.to(barEl, {
        x,
        width,
        duration: 0.35,
        ease: "expo.out",
      });
    }
  }, [activeId, tabs]);

  const handleKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = tabs.length - 1;
    else return;

    e.preventDefault();
    const target = tabs[nextIndex];
    if (!target) return;
    onChange(target.id);
    tabRefs.current.get(target.id)?.focus();
  };

  return (
    <div ref={listRef} className="t-tabs" role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab, index) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              if (el) tabRefs.current.set(tab.id, el);
              else tabRefs.current.delete(tab.id);
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`t-tab ${active ? "t-tab-active" : ""}`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span className="px-2 py-0.5 rounded-full bg-(--t-card-3) text-[11px] font-bold text-(--t-muted) leading-none">
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
      <span
        ref={barRef}
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-0.5 bg-(--t-primary) rounded-full pointer-events-none"
      />
    </div>
  );
}

export interface DashboardSegmentOption<T extends string> {
  id: T;
  label: string;
}

interface DashboardSegmentedProps<T extends string> {
  options: readonly DashboardSegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
}

export function DashboardSegmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = "Opciones",
}: DashboardSegmentedProps<T>) {
  const pillRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<Map<T, HTMLButtonElement>>(new Map());

  useLayoutEffect(() => {
    const pillEl = pillRef.current;
    const activeBtn = btnRefs.current.get(value);
    if (!pillEl || !activeBtn) return;

    pillEl.dataset.count = String(options.length);
    const x = activeBtn.offsetLeft - 4;
    const width = activeBtn.offsetWidth;

    if (prefersReducedMotion()) {
      gsap.set(pillEl, { x, width });
    } else {
      gsap.to(pillEl, {
        x,
        width,
        duration: 0.32,
        ease: "expo.out",
      });
    }
  }, [value, options]);

  const handleKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % options.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + options.length) % options.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = options.length - 1;
    else return;

    e.preventDefault();
    const target = options[nextIndex];
    if (!target) return;
    onChange(target.id);
    btnRefs.current.get(target.id)?.focus();
  };

  return (
    <div className="t-seg" role="tablist" aria-label={ariaLabel}>
      <span
        ref={pillRef}
        aria-hidden="true"
        className="absolute top-1 bottom-1 left-1 rounded-full bg-(--t-seg-thumb) shadow-[inset_0_0_0_1px_var(--t-line),0_1px_2px_rgba(0,0,0,0.12)] pointer-events-none"
      />
      {options.map((opt, index) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              if (el) btnRefs.current.set(opt.id, el);
              else btnRefs.current.delete(opt.id);
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`t-seg-btn ${active ? "t-seg-active" : ""}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
