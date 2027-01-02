"use client";

import {
  FiAlertTriangle,
  FiCopy,
  FiEdit3,
  FiRotateCcw,
  FiSave,
  FiStar,
  FiTrash2,
} from "react-icons/fi";
import type { WhatsAppEditorState } from "../hooks/use-whatsapp-editor";
import {
  SUPPORTED_WHATSAPP_VARS,
  WHATSAPP_CATEGORY_LABELS,
  type WhatsAppCategory,
  type WhatsAppTemplateItem,
} from "../whatsapp.utils";

const FORMAT_ACTIONS = [
  { marker: "*", label: "*Negrita*", className: "font-bold", title: "Negrita" },
  { marker: "_", label: "_Cursiva_", className: "italic", title: "Cursiva" },
  {
    marker: "~",
    label: "~Tachado~",
    className: "line-through",
    title: "Tachado",
  },
  {
    marker: "`",
    label: "`Código`",
    className: "font-mono",
    title: "Código",
  },
] as const;

interface WhatsAppTemplateEditorProps {
  editor: WhatsAppEditorState;
  template: WhatsAppTemplateItem;
}

export function WhatsAppTemplateEditor({
  editor,
  template,
}: WhatsAppTemplateEditorProps) {
  return (
    <form
      onSubmit={(e) => void editor.handleSaveCurrent(e)}
      noValidate
      data-card
      className="t-card rounded-[22px] p-4 md:p-5 min-w-0 space-y-4"
    >
      <div className="t-chead flex-wrap">
        <span className="t-disc" aria-hidden="true">
          <FiEdit3 className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-(--t-text) truncate">
            Editor de plantilla
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="t-pill t-pill-neutral">
              {WHATSAPP_CATEGORY_LABELS[editor.draftCategory]}
            </span>
            {template.systemKey && (
              <span className="t-pill t-pill-neutral">
                Plantilla del sistema
              </span>
            )}
            {editor.isDirty && (
              <span className="t-pill t-pill-dot t-pill-warn">Sin guardar</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => void editor.handleToggleFavorite(template.id)}
            className="t-ibtn size-8.5"
            title="Destacar plantilla"
            aria-label="Destacar plantilla"
          >
            <FiStar
              className={`size-4 ${
                template.favorite ? "fill-current text-(--t-star)" : ""
              }`}
            />
          </button>
          <button
            type="button"
            onClick={() => void editor.handleDuplicateTemplate(template)}
            className="t-ibtn size-8.5"
            title="Duplicar"
            aria-label="Duplicar plantilla"
          >
            <FiCopy className="size-4" />
          </button>
          {template.systemKey ? (
            <button
              type="button"
              onClick={() => void editor.handleResetSystemTemplate(template.id)}
              className="t-ibtn size-8.5"
              title="Restaurar texto predeterminado"
              aria-label="Restaurar texto predeterminado"
            >
              <FiRotateCcw className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => editor.setDeleteConfirmId(template.id)}
              className="t-ibtn size-8.5 text-(--t-bad)"
              title="Eliminar"
              aria-label="Eliminar plantilla"
            >
              <FiTrash2 className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
        <div>
          <label htmlFor="wa-tpl-name" className="t-field-label">
            Nombre de la plantilla
          </label>
          <input
            id="wa-tpl-name"
            type="text"
            value={editor.draftName}
            onChange={(e) => editor.handleDraftNameChange(e.target.value)}
            aria-invalid={Boolean(editor.templateErrors.name)}
            className="t-input w-full"
          />
          {editor.templateErrors.name && (
            <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
              {editor.templateErrors.name}
            </span>
          )}
        </div>

        <div>
          <label htmlFor="wa-tpl-cat" className="t-field-label">
            Categoría
          </label>
          <select
            id="wa-tpl-cat"
            value={editor.draftCategory}
            onChange={(e) =>
              editor.setDraftCategory(e.target.value as WhatsAppCategory)
            }
            className="t-select custom-select w-full"
          >
            {(
              Object.entries(WHATSAPP_CATEGORY_LABELS) as Array<
                [WhatsAppCategory, string]
              >
            ).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2 rounded-2xl bg-(--t-card-2) p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-(--t-muted)">
            Formato
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {FORMAT_ACTIONS.map((action) => {
              const active = editor.activeFormats[action.marker];
              return (
                <button
                  key={action.marker}
                  type="button"
                  aria-pressed={active}
                  title={action.title}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => editor.wrapSelection(action.marker)}
                  className={`t-btn-sm t-fmt-btn h-7 px-2.5 ${action.className}`}
                >
                  {action.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-(--t-line)">
          <span className="text-[11.5px] font-semibold text-(--t-muted) mr-1">
            Variables:
          </span>
          {SUPPORTED_WHATSAPP_VARS.map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => editor.insertAtCursor(`{${v.key}}`)}
              className="t-chip h-7 px-2.5 text-[11.5px]"
              title={`Ejemplo: ${v.sample}`}
            >
              {`{${v.key}}`}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="wa-tpl-body" className="t-field-label">
          Cuerpo del mensaje
        </label>
        <textarea
          ref={editor.textareaRef}
          id="wa-tpl-body"
          rows={7}
          value={editor.draftBody}
          onChange={(e) => {
            editor.handleDraftBodyChange(e.target.value);
            editor.syncActiveFormats(e.currentTarget);
          }}
          onSelect={(e) => editor.syncActiveFormats(e.currentTarget)}
          onClick={(e) => editor.syncActiveFormats(e.currentTarget)}
          onKeyUp={(e) => editor.syncActiveFormats(e.currentTarget)}
          onFocus={(e) => editor.syncActiveFormats(e.currentTarget)}
          aria-invalid={Boolean(editor.templateErrors.body)}
          className="t-textarea w-full leading-relaxed"
        />
        {editor.templateErrors.body && (
          <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
            {editor.templateErrors.body}
          </span>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11.5px] text-(--t-muted) tabular-nums">
          <span>
            {editor.draftBody.length} caracteres ·{" "}
            {editor.draftBody.split("\n").length} líneas
          </span>
          {editor.unknownVars.length > 0 && (
            <span className="inline-flex items-center gap-1 text-(--t-warn) font-semibold">
              <FiAlertTriangle className="size-3.5" />
              Variables no reconocidas:{" "}
              {editor.unknownVars.map((v) => `{${v}}`).join(", ")}
            </span>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="submit"
          disabled={!editor.isDirty}
          className="t-btn-primary disabled:opacity-50"
        >
          <FiSave className="size-4" />
          Guardar cambios
        </button>
      </div>
    </form>
  );
}
