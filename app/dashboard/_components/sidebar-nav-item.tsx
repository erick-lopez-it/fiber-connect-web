"use client";

import Link from "next/link";
import { FiChevronDown, FiChevronRight } from "react-icons/fi";
import type { NavItem, NavSubItem } from "./nav.config";

interface SidebarNavItemProps {
  item: NavItem;
  isCollapsed: boolean;
  active: boolean;
  badge: number;
  expanded: boolean;
  onToggleGroup: (href: string, nextExpanded: boolean) => void;
  isSubItemActive: (parentHref: string, sub: NavSubItem) => boolean;
}

export function SidebarNavItem({
  item,
  isCollapsed,
  active,
  badge,
  expanded,
  onToggleGroup,
  isSubItemActive,
}: SidebarNavItemProps) {
  const Icon = item.icon;
  const hasSub = Boolean(item.subItems && !isCollapsed);
  const isHotBadge = item.href === "/dashboard/orders" && badge > 0;

  return (
    <div className="group/rail relative">
      <Link
        href={item.href}
        prefetch={item.href === "/dashboard/audit" ? false : undefined}
        data-active={active ? "true" : undefined}
        aria-current={active && !hasSub ? "page" : undefined}
        aria-expanded={hasSub ? expanded : undefined}
        title={isCollapsed ? item.label : undefined}
        onClick={
          hasSub
            ? (e) => {
                if (active) {
                  e.preventDefault();
                  onToggleGroup(item.href, !expanded);
                } else {
                  onToggleGroup(item.href, true);
                }
              }
            : undefined
        }
        className={`t-side-link ${
          isCollapsed
            ? ""
            : "gap-2.5 min-[1000px]:pl-3.5 min-[1000px]:pr-3 min-[1000px]:justify-between"
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className="shrink-0 transition-colors size-4.75"
            aria-hidden="true"
          />
          {isCollapsed ? (
            <span className="sr-only">
              {item.label}
              {badge > 0 ? ` (${badge} pendientes)` : ""}
            </span>
          ) : (
            <span className="truncate">{item.label}</span>
          )}
        </span>

        {!isCollapsed && (badge > 0 || hasSub) && (
          <span className="flex items-center gap-1.5 shrink-0">
            {badge > 0 && (
              <span
                className={`min-w-5.5 h-5 px-1.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center shrink-0 ${
                  isHotBadge
                    ? "bg-(--t-side-accent) text-(--t-on-side-accent)"
                    : active
                      ? "bg-black/10 text-(--t-side-active-ink)"
                      : "bg-white/10 text-(--t-side-text)"
                }`}
              >
                {badge}
              </span>
            )}
            {hasSub &&
              (expanded ? (
                <FiChevronDown className="opacity-80 size-3.5" />
              ) : (
                <FiChevronRight className="opacity-70 size-3.5" />
              ))}
          </span>
        )}

        {isCollapsed && badge > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-(--t-side-accent) text-(--t-on-side-accent) ring-2 ring-(--t-side) text-[10px] font-bold inline-flex items-center justify-center leading-none"
          >
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </Link>

      {hasSub && expanded && item.subItems && (
        <div className="nav__sub">
          {item.subItems.map((sub) => {
            const subActive = isSubItemActive(item.href, sub);
            return (
              <Link
                key={sub.href}
                href={sub.href}
                className="nav__subitem"
                aria-current={subActive ? "page" : undefined}
              >
                {sub.label}
              </Link>
            );
          })}
        </div>
      )}

      {isCollapsed && (
        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 pointer-events-none opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100">
          <div className="bg-(--t-side) text-(--t-side-text) text-[12.5px] font-semibold px-2.5 py-1.5 rounded-[10px] whitespace-nowrap shadow-lg ring-1 ring-white/10">
            {item.label}
          </div>
        </div>
      )}
    </div>
  );
}
