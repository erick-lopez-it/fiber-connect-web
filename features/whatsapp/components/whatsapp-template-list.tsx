"use client";

import { FiFileText, FiSearch, FiStar } from "react-icons/fi";
import {
  WHATSAPP_CATEGORY_LABELS,
  type WhatsAppCategoryFilter,
  type WhatsAppTemplateItem,
} from "../whatsapp.utils";

const CATEGORY_FILTER_OPTIONS = [
  { id: "ALL", label: "Todas" },
  { id: "ORDENES", label: "Órdenes" },
  { id: "AGENDA", label: "Agenda" },
  { id: "COBROS", label: "Cobros" },
  { id: "PRESUPUESTOS", label: "Presup." },
  { id: "GENERAL", label: "General" },
] as const;

interface WhatsAppTemplateListProps {
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  categoryFilter: WhatsAppCategoryFilter;
  onCategoryFilterChange: (value: WhatsAppCategoryFilter) => void;
  templates: WhatsAppTemplateItem[];
  selectedTemplateId: string | null;
  onSelectTemplate: (id: string) => void;
}

export function WhatsAppTemplateList({
  searchTerm,
  onSearchTermChange,
  categoryFilter,
  onCategoryFilterChange,
  templates,
  selectedTemplateId,
  onSelectTemplate,
}: WhatsAppTemplateListProps) {
  return (
    <aside
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 min-w-0 space-y-3.5"
    >
      <div className="t-chead">
        <span className="t-disc" aria-hidden="true">
          <FiFileText className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
            Biblioteca
          </h2>
          <p className="text-[12px] text-(--t-muted) truncate">
            Plantillas disponibles
          </p>
        </div>
        <span className="t-badge tabular-nums">{templates.length}</span>
      </div>

      <div className="relative">
        <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--t-muted) size-4" />
        <input
          type="text"
          aria-label="Buscar plantillas de WhatsApp"
          placeholder="Buscar plantillas…"
          value={searchTerm}
          onChange={(e) => onSearchTermChange(e.target.value)}
          className="t-input t-input-search w-full"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_FILTER_OPTIONS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCategoryFilterChange(cat.id)}
            className={`t-chip h-7.5 px-2.5 text-[11.5px] ${
              categoryFilter === cat.id ? "t-chip-active" : ""
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="max-h-125 overflow-y-auto -mx-1 px-1">
        {templates.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-(--t-muted)">
            Sin plantillas para este filtro
          </p>
        ) : (
          templates.map((tpl) => {
            const active = selectedTemplateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className={`t-drow w-full text-left cursor-pointer rounded-[14px] px-2.5 transition-colors items-start! ${
                  active
                    ? "bg-(--t-card-2) text-(--t-text)"
                    : "hover:bg-(--t-hover) text-(--t-text)"
                }`}
              >
                <span
                  className={`t-tick mt-1 ${active ? "" : "t-tick-muted"}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold truncate">
                      {tpl.name}
                    </span>
                    {tpl.favorite && (
                      <FiStar className="size-3.5 shrink-0 fill-current text-(--t-star) opacity-90" />
                    )}
                  </div>
                  <p className="text-[12px] text-(--t-muted) line-clamp-2">
                    {tpl.body}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                    <span className="text-(--t-faint) truncate">
                      {WHATSAPP_CATEGORY_LABELS[tpl.category]}
                      {tpl.systemKey ? " · Automática" : ""}
                    </span>
                    {tpl.usageCount > 0 && (
                      <span className="t-badge tabular-nums shrink-0">
                        {tpl.usageCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
