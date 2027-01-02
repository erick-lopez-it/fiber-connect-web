"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { renderWhatsAppTemplate } from "@/shared/utils/whatsapp-templates";
import {
  extractUnknownTemplateVars,
  type WhatsAppActiveFormats,
  type WhatsAppCategory,
  type WhatsAppCategoryFilter,
  type WhatsAppFormatMarker,
  type WhatsAppTemplateItem,
} from "../whatsapp.utils";
import {
  applyTextareaSnippet,
  applyTextareaWrap,
  buildWhatsAppPreviewContext,
  copyWhatsAppPreview,
  createEmptyWhatsAppFormats,
  filterWhatsAppTemplates,
  getActiveWhatsAppFormats,
  runWhatsAppAction,
  type UseWhatsAppEditorOptions,
  validateWhatsAppTemplateDraft,
} from "../whatsapp-editor.utils";

export function useWhatsAppEditor({
  library,
  customers,
  companyBrandName,
  companyPhone,
  searchTerm,
  onActivateTemplatesTab,
  showSuccess,
  showError,
}: UseWhatsAppEditorOptions) {
  const [categoryFilter, setCategoryFilter] =
    useState<WhatsAppCategoryFilter>("ALL");
  const [selectedId, setSelectedId] = useState("");
  const [draftName, setDraftName] = useState("");
  const [draftCategory, setDraftCategory] =
    useState<WhatsAppCategory>("GENERAL");
  const [draftBody, setDraftBody] = useState("");
  const [templateErrors, setTemplateErrors] = useState<{
    name?: string;
    body?: string;
  }>({});
  const [previewTargetKey, setPreviewTargetKey] = useState("sample");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [activeFormats, setActiveFormats] = useState<WhatsAppActiveFormats>(
    createEmptyWhatsAppFormats,
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filteredTemplates = useMemo(
    () =>
      filterWhatsAppTemplates(library.templates, searchTerm, categoryFilter),
    [library.templates, searchTerm, categoryFilter],
  );

  const selectedTemplate = useMemo<WhatsAppTemplateItem | null>(() => {
    if (library.templates.length === 0) return null;
    return (
      library.templates.find((t) => t.id === selectedId) ??
      filteredTemplates[0] ??
      library.templates[0]
    );
  }, [library.templates, filteredTemplates, selectedId]);

  useEffect(() => {
    if (!selectedTemplate) return;
    setSelectedId(selectedTemplate.id);
    setDraftName(selectedTemplate.name);
    setDraftCategory(selectedTemplate.category);
    setDraftBody(selectedTemplate.body);
    setTemplateErrors({});
    setActiveFormats(createEmptyWhatsAppFormats());
  }, [selectedTemplate]);

  const isDirty = Boolean(
    selectedTemplate &&
      (draftName !== selectedTemplate.name ||
        draftCategory !== selectedTemplate.category ||
        draftBody !== selectedTemplate.body),
  );

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const handleSelectTemplate = useCallback(
    (nextId: string) => {
      if (nextId === selectedId) return;
      if (
        isDirty &&
        typeof window !== "undefined" &&
        !window.confirm(
          "Tenés cambios sin guardar en esta plantilla. ¿Querés descartarlos y cambiar de plantilla?",
        )
      ) {
        return;
      }
      setSelectedId(nextId);
    },
    [selectedId, isDirty],
  );

  const unknownVars = useMemo(
    () => extractUnknownTemplateVars(draftBody),
    [draftBody],
  );

  const previewContext = useMemo(
    () =>
      buildWhatsAppPreviewContext(
        customers,
        previewTargetKey,
        companyBrandName,
        companyPhone,
      ),
    [customers, previewTargetKey, companyBrandName, companyPhone],
  );

  const renderedPreview = useMemo(
    () => renderWhatsAppTemplate(draftBody, previewContext.vars),
    [draftBody, previewContext.vars],
  );

  const insertAtCursor = useCallback(
    (snippet: string) =>
      applyTextareaSnippet(
        textareaRef.current,
        draftBody,
        snippet,
        setDraftBody,
      ),
    [draftBody],
  );

  const syncActiveFormats = useCallback((el?: HTMLTextAreaElement | null) => {
    const textarea = el ?? textareaRef.current;
    if (!textarea) return;
    const next = getActiveWhatsAppFormats(
      textarea.value,
      textarea.selectionStart ?? 0,
      textarea.selectionEnd ?? 0,
    );
    setActiveFormats((prev) =>
      prev["*"] === next["*"] &&
      prev["_"] === next["_"] &&
      prev["~"] === next["~"] &&
      prev["`"] === next["`"]
        ? prev
        : next,
    );
  }, []);

  const wrapSelection = useCallback(
    (marker: WhatsAppFormatMarker) => {
      const result = applyTextareaWrap(
        textareaRef.current,
        draftBody,
        marker,
        setDraftBody,
      );
      if (!result) return;
      setActiveFormats(
        getActiveWhatsAppFormats(
          result.value,
          result.selectionStart,
          result.selectionEnd,
        ),
      );
    },
    [draftBody],
  );

  const run = (fn: () => Promise<void>, title: string, fallback: string) =>
    runWhatsAppAction(fn, title, fallback, showError);

  const handleDraftNameChange = (value: string) => {
    setDraftName(value);
    if (templateErrors.name)
      setTemplateErrors((p) => ({ ...p, name: undefined }));
  };

  const handleDraftBodyChange = (value: string) => {
    setDraftBody(value);
    if (templateErrors.body)
      setTemplateErrors((p) => ({ ...p, body: undefined }));
  };

  const handleSaveCurrent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;
    const nextErr = validateWhatsAppTemplateDraft(draftName, draftBody);
    setTemplateErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;
    await run(
      async () => {
        await library.updateTemplate(selectedTemplate.id, {
          name: draftName.trim(),
          category: draftCategory,
          body: draftBody,
        });
        showSuccess("Plantilla guardada", draftName.trim());
      },
      "Error al guardar",
      "No se pudo guardar la plantilla",
    );
  };

  const handleNewTemplate = () =>
    run(
      async () => {
        const created = await library.createTemplate({
          name: "Nueva plantilla",
          category: categoryFilter === "ALL" ? "GENERAL" : categoryFilter,
          body: "Hola {cliente}, te escribimos de *{empresa}* por ",
        });
        setSelectedId(created.id);
        onActivateTemplatesTab();
        showSuccess(
          "Plantilla creada",
          "Editá el mensaje y guardá los cambios.",
        );
      },
      "Error al crear",
      "No se pudo crear la plantilla",
    );

  const handleToggleFavorite = (id: string) =>
    run(
      () => library.toggleFavorite(id),
      "Error",
      "No se pudo actualizar la plantilla",
    );

  const handleDuplicateTemplate = (source: WhatsAppTemplateItem) =>
    run(
      async () => {
        const copy = await library.duplicateTemplate(source);
        setSelectedId(copy.id);
        showSuccess("Plantilla duplicada");
      },
      "Error al duplicar",
      "No se pudo duplicar la plantilla",
    );

  const handleResetSystemTemplate = (id: string) =>
    run(
      async () => {
        await library.resetSystemTemplate(id);
        showSuccess("Texto predeterminado restaurado");
      },
      "Error",
      "No se pudo restaurar la plantilla",
    );

  const handleDeleteTemplate = (id: string) =>
    run(
      async () => {
        await library.deleteTemplate(id);
        setDeleteConfirmId(null);
        setSelectedId("");
        showSuccess("Plantilla eliminada");
      },
      "Error al eliminar",
      "No se pudo eliminar la plantilla",
    );

  const handleCopyPreview = () =>
    copyWhatsAppPreview(renderedPreview, showSuccess, showError);

  return {
    categoryFilter,
    setCategoryFilter,
    setSelectedId: handleSelectTemplate,
    draftName,
    handleDraftNameChange,
    draftCategory,
    setDraftCategory,
    draftBody,
    handleDraftBodyChange,
    templateErrors,
    previewTargetKey,
    setPreviewTargetKey,
    deleteConfirmId,
    setDeleteConfirmId,
    textareaRef,
    filteredTemplates,
    selectedTemplate,
    isDirty,
    unknownVars,
    previewContext,
    renderedPreview,
    insertAtCursor,
    wrapSelection,
    activeFormats,
    syncActiveFormats,
    handleSaveCurrent,
    handleNewTemplate,
    handleToggleFavorite,
    handleDuplicateTemplate,
    handleResetSystemTemplate,
    handleDeleteTemplate,
    handleCopyPreview,
  };
}

export type WhatsAppEditorState = ReturnType<typeof useWhatsAppEditor>;
