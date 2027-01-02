"use client";

import { useCallback, useEffect, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { fetchAllPaginated } from "@/shared/utils/paginated-fetch";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  readWhatsAppTemplates,
} from "@/shared/utils/whatsapp-templates";
import type {
  WhatsAppCategory,
  WhatsAppSendLogEntry,
  WhatsAppTemplateItem,
} from "../whatsapp.utils";

function buildSeedLibrary(): WhatsAppTemplateItem[] {
  const sys = readWhatsAppTemplates();
  const now = new Date().toISOString();

  return [
    {
      id: "sys-orderConfirm",
      systemKey: "orderConfirm",
      name: "Confirmación de pedido",
      category: "ORDENES",
      body: sys.orderConfirm,
      favorite: true,
      usageCount: 0,
      updatedAt: now,
    },
    {
      id: "sys-techOnWay",
      systemKey: "techOnWay",
      name: "Técnico en camino",
      category: "AGENDA",
      body: sys.techOnWay,
      favorite: true,
      usageCount: 0,
      updatedAt: now,
    },
    {
      id: "sys-paymentReminder",
      systemKey: "paymentReminder",
      name: "Recordatorio de saldo",
      category: "COBROS",
      body: sys.paymentReminder,
      favorite: false,
      usageCount: 0,
      updatedAt: now,
    },
    {
      id: "sys-quoteSend",
      systemKey: "quoteSend",
      name: "Envío de presupuesto",
      category: "PRESUPUESTOS",
      body: sys.quoteSend,
      favorite: false,
      usageCount: 0,
      updatedAt: now,
    },
  ];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useWhatsAppLibrary() {
  const auth = useOptionalSession();
  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [sendLog, setSendLog] = useState<WhatsAppSendLogEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    if (!auth?.isAuthenticated) {
      setTemplates(buildSeedLibrary());
      setSendLog([]);
      setError(null);
      setLoaded(true);
      return;
    }

    setError(null);
    try {
      const [remoteTemplates, remoteLogs] = await Promise.all([
        apiGet<WhatsAppTemplateItem[]>(
          `${API_CONFIG.ENDPOINTS.WHATSAPP}/templates`,
        ),
        fetchAllPaginated<WhatsAppSendLogEntry>(
          `${API_CONFIG.ENDPOINTS.WHATSAPP}/send-logs`,
        ),
      ]);
      setTemplates(Array.isArray(remoteTemplates) ? remoteTemplates : []);
      setSendLog(remoteLogs);
    } catch (err) {
      setError(
        getErrorMessage(err, "No se pudo cargar la biblioteca de WhatsApp"),
      );
    } finally {
      setLoaded(true);
    }
  }, [auth?.isAuthenticated]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  const createTemplate = useCallback(
    async (input: {
      name: string;
      category: WhatsAppCategory;
      body: string;
    }): Promise<WhatsAppTemplateItem> => {
      if (!auth?.isAuthenticated) {
        const created: WhatsAppTemplateItem = {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: input.name,
          category: input.category,
          body: input.body,
          favorite: false,
          usageCount: 0,
          updatedAt: new Date().toISOString(),
        };
        setTemplates((prev) => [created, ...prev]);
        return created;
      }

      const remote = await apiPost<WhatsAppTemplateItem>(
        `${API_CONFIG.ENDPOINTS.WHATSAPP}/templates`,
        input,
      );
      setTemplates((prev) => [remote, ...prev]);
      return remote;
    },
    [auth?.isAuthenticated],
  );

  const updateTemplate = useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<WhatsAppTemplateItem, "name" | "category" | "body" | "favorite">
      >,
    ): Promise<WhatsAppTemplateItem | undefined> => {
      if (!auth?.isAuthenticated) {
        const updated = {
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        setTemplates((prev) =>
          prev.map((item) => (item.id === id ? { ...item, ...updated } : item)),
        );
        return;
      }

      const remote = await apiPatch<WhatsAppTemplateItem>(
        `${API_CONFIG.ENDPOINTS.WHATSAPP}/templates/${id}`,
        patch,
      );
      setTemplates((prev) =>
        prev.map((item) => (item.id === id ? remote : item)),
      );
      return remote;
    },
    [auth?.isAuthenticated],
  );

  const duplicateTemplate = useCallback(
    (source: WhatsAppTemplateItem): Promise<WhatsAppTemplateItem> => {
      return createTemplate({
        name: `${source.name} (copia)`,
        category: source.category,
        body: source.body,
      });
    },
    [createTemplate],
  );

  const deleteTemplate = useCallback(
    async (id: string): Promise<void> => {
      if (auth?.isAuthenticated) {
        await apiDelete(`${API_CONFIG.ENDPOINTS.WHATSAPP}/templates/${id}`);
      }
      setTemplates((prev) =>
        prev.filter((item) => item.id !== id || Boolean(item.systemKey)),
      );
    },
    [auth?.isAuthenticated],
  );

  const toggleFavorite = useCallback(
    async (id: string): Promise<void> => {
      const current = templates.find((t) => t.id === id);
      const nextFav = current ? !current.favorite : true;
      await updateTemplate(id, { favorite: nextFav });
    },
    [templates, updateTemplate],
  );

  const resetSystemTemplate = useCallback(
    async (id: string): Promise<void> => {
      const target = templates.find((t) => t.id === id);
      if (!target?.systemKey) return;
      const defaultBody = DEFAULT_WHATSAPP_TEMPLATES[target.systemKey];
      if (!defaultBody) return;
      await updateTemplate(id, { body: defaultBody });
    },
    [templates, updateTemplate],
  );

  const recordSend = useCallback(
    async (
      entry: Omit<WhatsAppSendLogEntry, "id" | "sentAt">,
    ): Promise<void> => {
      if (!auth?.isAuthenticated) {
        const item: WhatsAppSendLogEntry = {
          ...entry,
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sentAt: new Date().toISOString(),
        };
        setSendLog((prev) => [item, ...prev].slice(0, 60));
        return;
      }

      const remote = await apiPost<WhatsAppSendLogEntry>(
        `${API_CONFIG.ENDPOINTS.WHATSAPP}/send-logs`,
        {
          templateId: UUID_REGEX.test(entry.templateId)
            ? entry.templateId
            : null,
          templateName: entry.templateName,
          customerName: entry.customerName,
          phone: entry.phone,
          preview: entry.preview,
        },
      );
      setSendLog((prev) => [remote, ...prev].slice(0, 60));
      if (UUID_REGEX.test(entry.templateId)) {
        setTemplates((prev) =>
          prev.map((t) =>
            t.id === entry.templateId
              ? { ...t, usageCount: t.usageCount + 1 }
              : t,
          ),
        );
      }
    },
    [auth?.isAuthenticated],
  );

  const clearSendLog = useCallback(() => {
    setSendLog([]);
  }, []);

  return {
    templates,
    sendLog,
    loaded,
    error,
    refetch: loadLibrary,
    createTemplate,
    updateTemplate,
    duplicateTemplate,
    deleteTemplate,
    toggleFavorite,
    resetSystemTemplate,
    recordSend,
    clearSendLog,
  };
}
