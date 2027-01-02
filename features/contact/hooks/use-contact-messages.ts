"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  ApiError,
  apiClientWithMeta,
  apiPatch,
  type PaginationMeta,
} from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type {
  ContactMessage,
  ContactMessageStatus,
  ContactStatusFilter,
} from "../contact.types";

type ContactListPayload =
  ContactMessage[] | { items?: ContactMessage[]; messages?: ContactMessage[] };

function extractMessages(payload: ContactListPayload): ContactMessage[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.messages)) return payload.messages;
  return [];
}

interface UseContactMessagesOptions {
  enabled?: boolean;
  initialStatus?: ContactStatusFilter;
  limit?: number;
}

export function useContactMessages(options?: UseContactMessagesOptions) {
  const enabled = options?.enabled ?? true;
  const limit = options?.limit ?? 25;

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [statusFilter, setStatusFilterState] = useState<ContactStatusFilter>(
    options?.initialStatus ?? "ALL",
  );
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const fetchMessages = useCallback(async () => {
    if (!enabled) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      const res = await apiClientWithMeta<
        ContactListPayload,
        { pagination?: PaginationMeta }
      >(`${API_CONFIG.ENDPOINTS.CONTACT}?${params.toString()}`, {
        signal: controller.signal,
      });

      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }
      const list = extractMessages(res.data);
      setMessages(list);
      setPagination(
        res.meta?.pagination ?? {
          page,
          limit,
          total: list.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: page > 1,
        },
      );
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof ApiError && err.details?.aborted === true) ||
        requestId !== requestIdRef.current
      ) {
        return;
      }
      setError(
        getErrorMessage(err, "No se pudieron cargar los mensajes de contacto"),
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [enabled, page, limit, statusFilter]);

  useEffect(() => {
    if (!enabled) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      requestIdRef.current += 1;
      setLoading(false);
      return;
    }
    void fetchMessages();
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [enabled, fetchMessages]);

  const setStatusFilter = useCallback((next: ContactStatusFilter) => {
    setStatusFilterState(next);
    setPage(1);
  }, []);

  const updateStatus = useCallback(
    async (
      id: string,
      status: ContactMessageStatus,
    ): Promise<ContactMessage> => {
      setUpdatingId(id);
      try {
        const updated = await apiPatch<ContactMessage>(
          `${API_CONFIG.ENDPOINTS.CONTACT}/${id}`,
          { status },
        );
        if (statusFilter !== "ALL" && status !== statusFilter) {
          setMessages((prev) => prev.filter((m) => m.id !== id));
          setPagination((prev) => ({
            ...prev,
            total: Math.max(0, prev.total - 1),
          }));
        } else {
          setMessages((prev) =>
            prev.map((m) => (m.id === id ? { ...m, ...updated, status } : m)),
          );
        }
        return updated;
      } finally {
        setUpdatingId(null);
      }
    },
    [statusFilter],
  );

  return {
    messages,
    pagination,
    page,
    setPage,
    statusFilter,
    setStatusFilter,
    loading,
    error,
    updatingId,
    refetch: fetchMessages,
    updateStatus,
  };
}
