"use client";

import type { CustomerSummary } from "@/features/customers/customers.utils";
import ConfirmModal from "@/shared/ui/confirm-modal";
import type { WhatsAppEditorState } from "../hooks/use-whatsapp-editor";
import type { WhatsAppLaunchPayload } from "../whatsapp.utils";
import { WhatsAppPreviewRail } from "./whatsapp-preview-rail";
import { WhatsAppTemplateEditor } from "./whatsapp-template-editor";
import { WhatsAppTemplateList } from "./whatsapp-template-list";

interface WhatsAppTemplatesTabProps {
  editor: WhatsAppEditorState;
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  customers: CustomerSummary[];
  companyBrandName: string;
  onLaunchWhatsApp: (payload: WhatsAppLaunchPayload) => void;
}

export function WhatsAppTemplatesTab({
  editor,
  searchTerm,
  onSearchTermChange,
  customers,
  companyBrandName,
  onLaunchWhatsApp,
}: WhatsAppTemplatesTabProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 items-start xl:grid-cols-12">
        <div className="xl:col-span-3 min-w-0">
          <WhatsAppTemplateList
            searchTerm={searchTerm}
            onSearchTermChange={onSearchTermChange}
            categoryFilter={editor.categoryFilter}
            onCategoryFilterChange={editor.setCategoryFilter}
            templates={editor.filteredTemplates}
            selectedTemplateId={editor.selectedTemplate?.id ?? null}
            onSelectTemplate={editor.setSelectedId}
          />
        </div>

        <div className="xl:col-span-5 min-w-0">
          {editor.selectedTemplate ? (
            <WhatsAppTemplateEditor
              editor={editor}
              template={editor.selectedTemplate}
            />
          ) : (
            <div
              data-card
              className="t-card rounded-[22px] p-8 text-center text-[13.5px] text-(--t-muted)"
            >
              Seleccioná una plantilla para editar su contenido
            </div>
          )}
        </div>

        <div className="xl:col-span-4 min-w-0">
          <WhatsAppPreviewRail
            customers={customers}
            companyBrandName={companyBrandName}
            previewTargetKey={editor.previewTargetKey}
            onPreviewTargetChange={editor.setPreviewTargetKey}
            previewContext={editor.previewContext}
            renderedPreview={editor.renderedPreview}
            selectedTemplate={editor.selectedTemplate}
            onCopyPreview={() => void editor.handleCopyPreview()}
            onLaunchWhatsApp={onLaunchWhatsApp}
          />
        </div>
      </div>

      {editor.deleteConfirmId && (
        <ConfirmModal
          isOpen={true}
          title="Eliminar plantilla"
          message="¿Querés eliminar esta plantilla personalizada?"
          onConfirm={() =>
            void editor.handleDeleteTemplate(editor.deleteConfirmId ?? "")
          }
          onClose={() => editor.setDeleteConfirmId(null)}
          type="danger"
        />
      )}
    </>
  );
}
