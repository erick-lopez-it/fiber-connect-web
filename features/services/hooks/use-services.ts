"use client";

import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { useResource } from "@/shared/hooks/use-resource";
import { serviceResponseSchema } from "../services.schemas";
import type { Service } from "../services.types";

export const useServices = (options?: {
  initialData?: Service[];
  autoFetch?: boolean;
}) => {
  const session = useOptionalSession();
  const {
    data: services,
    loading,
    error,
    refetch,
    create,
    update,
    delete: deleteResource,
  } = useResource<Service>({
    endpoint: API_CONFIG.ENDPOINTS.SERVICES,
    fetchQuery: "limit=100",
    schema: serviceResponseSchema,
    initialData: options?.initialData,
    autoFetch: options?.autoFetch ?? true,
    defaultFetchError: "Error al cargar servicios",
    defaultCreateError: "Error al crear servicio",
    defaultUpdateError: "Error al actualizar servicio",
    defaultDeleteError: "Error al eliminar servicio",
    onCreateStrategy: "optimistic",
    onDeleteStrategy: "remove",
    requiresAuth: session !== undefined,
    session,
  });

  return {
    services,
    loading,
    error,
    refetch,
    createService: create,
    updateService: update,
    deleteService: deleteResource,
  };
};
