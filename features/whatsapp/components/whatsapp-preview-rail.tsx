"use client";

import {
  FiCheck,
  FiCopy,
  FiExternalLink,
  FiMessageCircle,
  FiSmartphone,
} from "react-icons/fi";
import type { CustomerSummary } from "@/features/customers/customers.utils";
import type {
  WhatsAppLaunchPayload,
  WhatsAppTemplateItem,
} from "../whatsapp.utils";
import { renderWhatsAppMarkdown } from "./whatsapp-markdown";

interface WhatsAppPreviewRailProps {
  customers: CustomerSummary[];
  companyBrandName: string;
  previewTargetKey: string;
  onPreviewTargetChange: (key: string) => void;
  previewContext: {
    customerName: string;
    phone: string;
    vars?: Record<string, string>;
  };
  renderedPreview: string;
  selectedTemplate: WhatsAppTemplateItem | null;
  onCopyPreview: () => void;
  onLaunchWhatsApp: (payload: WhatsAppLaunchPayload) => void;
}

export function WhatsAppPreviewRail({
  customers,
  companyBrandName,
  previewTargetKey,
  onPreviewTargetChange,
  previewContext,
  renderedPreview,
  selectedTemplate,
  onCopyPreview,
  onLaunchWhatsApp,
}: WhatsAppPreviewRailProps) {
  const previewRecipient = previewContext.customerName.trim() || "Usuario";

  return (
    <aside className="min-w-0 xl:sticky xl:top-22">
      <div
        data-card
        className="t-card rounded-[22px] p-4 md:p-5 min-w-0 space-y-3.5"
      >
        <div className="t-chead">
          <span className="t-disc" aria-hidden="true">
            <FiSmartphone className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
              Vista previa
            </h2>
            <p className="text-[12px] text-(--t-muted) truncate">
              Simulación en tiempo real
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="wa-preview-target" className="t-field-label">
            Cliente de prueba
          </label>
          <select
            id="wa-preview-target"
            value={previewTargetKey}
            onChange={(e) => onPreviewTargetChange(e.target.value)}
            className="t-select custom-select w-full h-10 text-[13px]"
          >
            <option value="sample">Datos de muestra</option>
            {customers.slice(0, 25).map((c) => (
              <option key={c.key} value={c.key}>
                {c.name}
                {c.phone ? ` · ${c.phone}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl overflow-hidden shadow-[inset_0_0_0_1px_var(--t-line)]">
          <div className="bg-[#075e54] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="size-7 rounded-full bg-white/15 flex items-center justify-center text-[11px] font-bold shrink-0">
                FC
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold truncate leading-tight">
                  {companyBrandName}
                </p>
                <p className="text-[10.5px] opacity-80 leading-tight">
                  para {previewRecipient}
                </p>
              </div>
            </div>
            <FiMessageCircle className="size-4 opacity-80 shrink-0" />
          </div>

          <div className="bg-[#efeae2] dark:bg-[#0b141a] p-3.5 min-h-44 flex flex-col justify-end">
            <div className="ml-auto max-w-[92%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] dark:bg-[#005c4b] text-[#111b21] dark:text-[#e9edef] px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs">
              {renderedPreview ? (
                renderWhatsAppMarkdown(renderedPreview)
              ) : (
                <span className="opacity-60">Escribí un mensaje…</span>
              )}
              <div className="flex items-center justify-end gap-1 mt-1 text-[10px] opacity-65">
                <span>
                  {new Date().toLocaleTimeString("es-AR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <FiCheck className="size-3" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onCopyPreview} className="t-btn">
            <FiCopy className="size-4" />
            Copiar
          </button>
          <button
            type="button"
            disabled={!selectedTemplate || !renderedPreview.trim()}
            onClick={() => {
              if (!selectedTemplate) return;
              onLaunchWhatsApp({
                templateId: selectedTemplate.id,
                templateName: selectedTemplate.name,
                customerName: previewRecipient,
                phone: previewContext.phone,
                message: renderedPreview,
              });
            }}
            className="t-btn-primary disabled:opacity-50"
          >
            <FiExternalLink className="size-4" />
            Abrir chat
          </button>
        </div>
      </div>
    </aside>
  );
}
