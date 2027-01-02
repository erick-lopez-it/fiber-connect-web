"use client";

import Image from "next/image";
import Link from "next/link";
import { FiHelpCircle, FiSettings } from "react-icons/fi";

interface SidebarFooterProps {
  isCollapsed: boolean;
  isSettingsFooterActive: boolean;
  onOpenHelp: () => void;
  displayName: string;
  initials: string;
  avatarUrl: string | null;
  roleSubtitle: string;
}

export function SidebarFooter({
  isCollapsed,
  isSettingsFooterActive,
  onOpenHelp,
  displayName,
  initials,
  avatarUrl,
  roleSubtitle,
}: SidebarFooterProps) {
  return (
    <div className="fc-side-foot">
      <div className="group/rail relative">
        <Link
          href="/dashboard/settings"
          data-active={isSettingsFooterActive ? "true" : undefined}
          aria-current={isSettingsFooterActive ? "page" : undefined}
          title={isCollapsed ? "Configuración" : undefined}
          className={`t-side-link ${
            isCollapsed ? "" : "gap-2.5 min-[1000px]:pl-3.5 min-[1000px]:pr-3"
          }`}
        >
          <FiSettings className="shrink-0 size-4.75" aria-hidden="true" />
          {isCollapsed ? (
            <span className="sr-only">Configuración</span>
          ) : (
            <span className="truncate">Configuración</span>
          )}
        </Link>
        {isCollapsed && (
          <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 pointer-events-none opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100">
            <div className="bg-(--t-side) text-(--t-side-text) text-[12.5px] font-semibold px-2.5 py-1.5 rounded-[10px] whitespace-nowrap shadow-lg ring-1 ring-white/10">
              Configuración
            </div>
          </div>
        )}
      </div>

      <div className="group/rail relative">
        <button
          type="button"
          onClick={onOpenHelp}
          title={isCollapsed ? "Centro de ayuda" : undefined}
          className={`t-side-link cursor-pointer ${
            isCollapsed ? "" : "gap-2.5 min-[1000px]:pl-3.5 min-[1000px]:pr-3"
          }`}
        >
          <FiHelpCircle className="shrink-0 size-4.75" aria-hidden="true" />
          {isCollapsed ? (
            <span className="sr-only">Centro de ayuda</span>
          ) : (
            <span className="truncate">Centro de ayuda</span>
          )}
        </button>
        {isCollapsed && (
          <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 pointer-events-none opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100">
            <div className="bg-(--t-side) text-(--t-side-text) text-[12.5px] font-semibold px-2.5 py-1.5 rounded-[10px] whitespace-nowrap shadow-lg ring-1 ring-white/10">
              Centro de ayuda
            </div>
          </div>
        )}
      </div>

      <div className="group/rail relative">
        <Link
          href="/dashboard/settings?tab=profile"
          prefetch={false}
          data-tip={displayName}
          title={isCollapsed ? displayName : undefined}
          className={`me ${isCollapsed ? "justify-center px-0 py-1.5" : ""}`}
        >
          <span className="rounded-full bg-(--t-side-2) text-(--t-side-text) text-[12px] font-bold flex items-center justify-center shrink-0 ring-1 ring-white/15 size-9 overflow-hidden">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={displayName}
                width={36}
                height={36}
                unoptimized
                className="size-full object-cover"
              />
            ) : (
              initials
            )}
          </span>
          {isCollapsed ? (
            <span className="sr-only">{displayName}</span>
          ) : (
            <span className="me__text">
              <span className="me__name">{displayName}</span>
              <span className="me__role">{roleSubtitle}</span>
            </span>
          )}
        </Link>
        {isCollapsed && (
          <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 pointer-events-none opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100">
            <div className="bg-(--t-side) text-(--t-side-text) text-[12.5px] font-semibold px-2.5 py-1.5 rounded-[10px] whitespace-nowrap shadow-lg ring-1 ring-white/10">
              {displayName}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
