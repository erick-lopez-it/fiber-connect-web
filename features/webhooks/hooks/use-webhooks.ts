"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import {
  ApiError,
  apiClientWithMeta,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
} from "@/shared/utils/api-client";
import { getErrorMessage } from "@/shared/utils/error-handler";
import type {
  CreateWebhookEndpointInput,
  UpdateWebhookEndpointInput,
  WebhookDeliveriesFilter,
  WebhookDelivery,
  WebhookEndpoint,
} from "../webhooks.types";

type EndpointsResponseShape =
  | WebhookEndpoint[]
  | { items?: WebhookEndpoint[]; endpoints?: WebhookEndpoint[] };

type DeliveriesResponseShape =
  | WebhookDelivery[]
  | {
      items?: WebhookDelivery[];
      deliveries?: WebhookDelivery[];
      total?: number;
    };

function normalizeEndpoints(data: EndpointsResponseShape): WebhookEndpoint[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.endpoints)) return data.endpoints;
  return [];
}

function normalizeDeliveries(
  data: DeliveriesResponseShape,
  metaTotal?: number,
): { items: WebhookDelivery[]; total: number } {
  if (Array.isArray(data)) {
    return { items: data, total: metaTotal ?? data.length };
  }
  const items = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data?.deliveries)
      ? data.deliveries
      : [];
  const total =
    typeof data?.total === "number" ? data.total : (metaTotal ?? items.length);
  return { items, total };
}

export function useWebhooks(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;

  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>([]);
  const [loadingEndpoints, setLoadingEndpoints] = useState(enabled);
  const [errorEndpoints, setErrorEndpoints] = useState<string | null>(null);

  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [deliveriesTotal, setDeliveriesTotal] = useState(0);
  const [loadingDeliveries, setLoadingDeliveries] = useState(false);
  const [errorDeliveries, setErrorDeliveries] = useState<string | null>(null);

  const [filters, setFilters] = useState<WebhookDeliveriesFilter>({
    endpointId: "",
    status: "",
    type: "",
    limit: 25,
    offset: 0,
  });

  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const endpointsAbortRef = useRef<AbortController | null>(null);
  const endpointsRequestIdRef = useRef(0);
  const deliveriesAbortRef = useRef<AbortController | null>(null);
  const deliveriesRequestIdRef = useRef(0);

  const fetchEndpoints = useCallback(async () => {
    if (!enabled) return;
    endpointsAbortRef.current?.abort();
    const controller = new AbortController();
    endpointsAbortRef.current = controller;
    const requestId = ++endpointsRequestIdRef.current;

    setLoadingEndpoints(true);
    setErrorEndpoints(null);
    try {
      const res = await apiGet<EndpointsResponseShape>(
        API_CONFIG.ENDPOINTS.WEBHOOKS_ENDPOINTS,
        { signal: controller.signal },
      );
      if (
        requestId !== endpointsRequestIdRef.current ||
        controller.signal.aborted
      ) {
        return;
      }
      setEndpoints(normalizeEndpoints(res));
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof ApiError && err.details?.aborted === true) ||
        requestId !== endpointsRequestIdRef.current
      ) {
        return;
      }
      setErrorEndpoints(
        getErrorMessage(err, "No se pudieron cargar los endpoints de webhooks"),
      );
    } finally {
      if (requestId === endpointsRequestIdRef.current) {
        setLoadingEndpoints(false);
      }
      if (endpointsAbortRef.current === controller) {
        endpointsAbortRef.current = null;
      }
    }
  }, [enabled]);

  const fetchDeliveries = useCallback(
    async (activeFilters: WebhookDeliveriesFilter = filters) => {
      if (!enabled) return;
      deliveriesAbortRef.current?.abort();
      const controller = new AbortController();
      deliveriesAbortRef.current = controller;
      const requestId = ++deliveriesRequestIdRef.current;

      setLoadingDeliveries(true);
      setErrorDeliveries(null);
      try {
        const params = new URLSearchParams();
        if (activeFilters.endpointId) {
          params.set("endpointId", activeFilters.endpointId);
        }
        if (activeFilters.status) {
          params.set("status", activeFilters.status);
        }
        if (activeFilters.type) {
          params.set("type", activeFilters.type);
        }
        params.set("limit", String(activeFilters.limit));
        params.set("offset", String(activeFilters.offset));

        const res = await apiClientWithMeta<DeliveriesResponseShape>(
          `${API_CONFIG.ENDPOINTS.WEBHOOKS_DELIVERIES}?${params.toString()}`,
          { signal: controller.signal },
        );
        if (
          requestId !== deliveriesRequestIdRef.current ||
          controller.signal.aborted
        ) {
          return;
        }
        const normalized = normalizeDeliveries(
          res.data,
          res.meta?.pagination?.total,
        );
        setDeliveries(normalized.items);
        setDeliveriesTotal(normalized.total);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.details?.aborted === true) ||
          requestId !== deliveriesRequestIdRef.current
        ) {
          return;
        }
        setErrorDeliveries(
          getErrorMessage(err, "No se pudo cargar el historial de entregas"),
        );
      } finally {
        if (requestId === deliveriesRequestIdRef.current) {
          setLoadingDeliveries(false);
        }
        if (deliveriesAbortRef.current === controller) {
          deliveriesAbortRef.current = null;
        }
      }
    },
    [enabled, filters],
  );

  useEffect(() => {
    if (!enabled) {
      endpointsAbortRef.current?.abort();
      endpointsAbortRef.current = null;
      endpointsRequestIdRef.current += 1;
      setLoadingEndpoints(false);
      return;
    }
    void fetchEndpoints();
    return () => {
      endpointsAbortRef.current?.abort();
      endpointsAbortRef.current = null;
    };
  }, [enabled, fetchEndpoints]);

  useEffect(() => {
    if (!enabled) {
      deliveriesAbortRef.current?.abort();
      deliveriesAbortRef.current = null;
      deliveriesRequestIdRef.current += 1;
      return;
    }
    void fetchDeliveries(filters);
    return () => {
      deliveriesAbortRef.current?.abort();
      deliveriesAbortRef.current = null;
    };
  }, [enabled, filters, fetchDeliveries]);

  const createEndpoint = useCallback(
    async (input: CreateWebhookEndpointInput): Promise<WebhookEndpoint> => {
      const created = await apiPost<WebhookEndpoint>(
        API_CONFIG.ENDPOINTS.WEBHOOKS_ENDPOINTS,
        input,
      );
      await fetchEndpoints();
      return created;
    },
    [fetchEndpoints],
  );

  const updateEndpoint = useCallback(
    async (
      id: string,
      input: UpdateWebhookEndpointInput,
    ): Promise<WebhookEndpoint> => {
      setMutatingId(id);
      try {
        const updated = await apiPatch<WebhookEndpoint>(
          `${API_CONFIG.ENDPOINTS.WEBHOOKS_ENDPOINTS}/${id}`,
          input,
        );
        setEndpoints((prev) =>
          prev.map((ep) => (ep.id === id ? { ...ep, ...updated } : ep)),
        );
        return updated;
      } finally {
        setMutatingId(null);
      }
    },
    [],
  );

  const deleteEndpoint = useCallback(async (id: string): Promise<void> => {
    setMutatingId(id);
    try {
      await apiDelete(`${API_CONFIG.ENDPOINTS.WEBHOOKS_ENDPOINTS}/${id}`);
      setEndpoints((prev) => prev.filter((ep) => ep.id !== id));
    } finally {
      setMutatingId(null);
    }
  }, []);

  const retryDelivery = useCallback(
    async (deliveryId: string): Promise<void> => {
      setRetryingId(deliveryId);
      try {
        await apiPost(API_CONFIG.ENDPOINTS.WEBHOOKS_RETRY(deliveryId));
        await fetchDeliveries(filters);
      } finally {
        setRetryingId(null);
      }
    },
    [fetchDeliveries, filters],
  );

  return {
    endpoints,
    loadingEndpoints,
    errorEndpoints,
    deliveries,
    deliveriesTotal,
    loadingDeliveries,
    errorDeliveries,
    filters,
    setFilters,
    mutatingId,
    retryingId,
    fetchEndpoints,
    fetchDeliveries,
    createEndpoint,
    updateEndpoint,
    deleteEndpoint,
    retryDelivery,
  };
}
