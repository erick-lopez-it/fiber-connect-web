import type { ZodType } from "zod";
import { API_CONFIG } from "@/shared/config/api.config";
import { API_REQUEST_TIMEOUT } from "@/shared/config/app.config";
import { notifyRequiresLogin } from "@/shared/config/auth-session.config";

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiClientOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuthRefresh?: boolean;
  schema?: ZodType;
}

export interface ProblemIssue {
  path?: Array<string | number>;
  message?: string;
  code?: string;
}

interface ApiResponse<T = unknown> {
  data?: T;
  meta?: Record<string, unknown>;
  message?: string;
  error?: string;
  success?: boolean;
  detail?: string;
  title?: string;
  code?: string;
  errors?: ProblemIssue[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

const refreshExcludedEndpoints = new Set<string>([
  API_CONFIG.ENDPOINTS.AUTH.LOGIN,
  API_CONFIG.ENDPOINTS.AUTH.VERIFY_OTP,
  API_CONFIG.ENDPOINTS.AUTH.RESEND_OTP,
  API_CONFIG.ENDPOINTS.AUTH.REFRESH,
  API_CONFIG.ENDPOINTS.AUTH.LOGOUT,
  API_CONFIG.ENDPOINTS.AUTH.LOGOUT_ALL,
  API_CONFIG.ENDPOINTS.AUTH.PASSWORD_RESET,
  API_CONFIG.ENDPOINTS.AUTH.PASSWORD_RESET_CONFIRM,
]);

function normalizeEndpointPath(endpoint: string): string {
  const questionIdx = endpoint.indexOf("?");
  return questionIdx === -1 ? endpoint : endpoint.slice(0, questionIdx);
}

async function refreshAuthToken(): Promise<boolean> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const response = await fetchWithTimeout(
        `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.REFRESH}`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: "{}",
        },
      );

      const data = await parseJsonResponse<{ success: boolean }>(response);

      if (response.ok && data?.success) {
        return true;
      }

      if (response.status === 400 || response.status === 401) {
        return false;
      }

      if (response.status >= 500 || response.status === 429) {
        throw new ApiError(response.status, "No pudimos comprobar la sesión");
      }

      return false;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function parseJsonResponse<T>(
  response: Response,
): Promise<ApiResponse<T> | null> {
  try {
    const contentType = response.headers
      .get("content-type")
      ?.split(";", 1)[0]
      .trim()
      .toLowerCase();
    if (
      contentType === "application/json" ||
      contentType === "application/problem+json"
    ) {
      return await response.json();
    }
  } catch {}
  return null;
}

function buildApiError<T>(
  status: number,
  payload: ApiResponse<T> | null,
  fallbackMessage: string,
  extra?: Record<string, unknown>,
): ApiError {
  const message =
    payload?.detail || payload?.error || payload?.title || fallbackMessage;
  const details =
    payload || extra
      ? { ...(payload as Record<string, unknown> | null), ...extra }
      : undefined;
  return new ApiError(status, message, details);
}

async function unwrapEnvelopeResponse<T, M>(
  response: Response,
  schema?: ZodType,
): Promise<{ data: T; meta?: M }> {
  if (response.status === 204) {
    return { data: undefined as T, meta: undefined };
  }

  const payload = await parseJsonResponse<T>(response);
  if (!payload) {
    throw new ApiError(502, "La API devolvió una respuesta no válida", {
      upstreamStatus: response.status,
    });
  }

  if (payload.success !== true) {
    throw buildApiError(response.status, payload, "Error en la petición");
  }

  if (schema) {
    const result = schema.safeParse(payload.data);
    if (!result.success) {
      throw new ApiError(
        502,
        "La API devolvió datos con un formato no válido",
        { code: "INVALID_API_RESPONSE" },
      );
    }
    return { data: result.data as T, meta: payload.meta as M | undefined };
  }

  return { data: payload.data as T, meta: payload.meta as M | undefined };
}

async function fetchWithTimeout(
  url: string,
  config: RequestInit,
  timeout: number = API_REQUEST_TIMEOUT,
): Promise<Response> {
  const deadline = AbortSignal.timeout(timeout);
  return fetch(url, {
    ...config,
    signal: config.signal
      ? AbortSignal.any([config.signal, deadline])
      : deadline,
  });
}

async function executeApiRequest<
  T = unknown,
  M = { pagination?: PaginationMeta },
>(
  endpoint: string,
  options?: ApiClientOptions,
): Promise<{ data: T; meta?: M }> {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  const { body, schema, skipAuthRefresh, ...restOptions } = options || {};

  const headers = new Headers(API_CONFIG.DEFAULT_OPTIONS.headers);
  new Headers(restOptions.headers).forEach((value, key) => {
    headers.set(key, value);
  });

  const config: RequestInit = {
    ...API_CONFIG.DEFAULT_OPTIONS,
    ...restOptions,
    headers,
  };

  if (body instanceof FormData) {
    headers.delete("Content-Type");
    config.body = body;
  } else if (body !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    config.body = JSON.stringify(body);
  }

  try {
    const response = await fetchWithTimeout(url, config);

    if (!response.ok) {
      const errorData = await parseJsonResponse<T>(response);
      const basePath = normalizeEndpointPath(endpoint);

      if (
        response.status === 401 &&
        !skipAuthRefresh &&
        !refreshExcludedEndpoints.has(basePath)
      ) {
        const refreshSuccess = await refreshAuthToken();

        if (refreshSuccess) {
          const retryResponse = await fetchWithTimeout(url, config);
          if (retryResponse.ok) {
            return unwrapEnvelopeResponse<T, M>(retryResponse, schema);
          }

          const retryData = await parseJsonResponse<T>(retryResponse);
          if (retryResponse.status === 401) {
            notifyRequiresLogin();
            throw buildApiError(
              retryResponse.status,
              retryData,
              "Sesión expirada",
              { requiresLogin: true },
            );
          }
          throw buildApiError(
            retryResponse.status,
            retryData,
            "La petición falló después de renovar la sesión",
          );
        }

        notifyRequiresLogin();
        throw new ApiError(401, "Sesión expirada", {
          requiresLogin: true,
          ...errorData,
        });
      }

      throw buildApiError(response.status, errorData, "Error en la petición");
    }

    return unwrapEnvelopeResponse<T, M>(response, schema);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (config.signal?.aborted) {
      throw new ApiError(0, "Solicitud cancelada", { aborted: true });
    }

    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase();
      if (
        error.name === "TimeoutError" ||
        error.name === "AbortError" ||
        errorMessage.includes("fetch failed") ||
        errorMessage.includes("failed to fetch") ||
        errorMessage.includes("networkerror") ||
        errorMessage.includes("network") ||
        errorMessage.includes("timeout") ||
        errorMessage.includes("err_connection_refused") ||
        errorMessage.includes("err_connection_reset")
      ) {
        throw new ApiError(0, "No se pudo conectar con el servicio", {
          networkError: true,
        });
      }
    }

    throw new ApiError(
      500,
      error instanceof Error ? error.message : "Error desconocido",
    );
  }
}

export async function apiClient<T = unknown>(
  endpoint: string,
  options?: ApiClientOptions,
): Promise<T> {
  const result = await executeApiRequest<T>(endpoint, options);
  return result.data;
}

export const apiGet = <T = unknown>(
  endpoint: string,
  options?: ApiClientOptions,
) => {
  return apiClient<T>(endpoint, { ...options, method: "GET" });
};

export const apiPost = <T = unknown>(
  endpoint: string,
  body?: unknown,
  options?: ApiClientOptions,
) => {
  return apiClient<T>(endpoint, { ...options, method: "POST", body });
};

export const apiPut = <T = unknown>(
  endpoint: string,
  body?: unknown,
  options?: ApiClientOptions,
) => {
  return apiClient<T>(endpoint, { ...options, method: "PUT", body });
};

export const apiDelete = <T = unknown>(
  endpoint: string,
  options?: ApiClientOptions,
) => {
  return apiClient<T>(endpoint, { ...options, method: "DELETE" });
};

export const apiPatch = <T = unknown>(
  endpoint: string,
  body?: unknown,
  options?: ApiClientOptions,
) => {
  return apiClient<T>(endpoint, { ...options, method: "PATCH", body });
};

export async function apiClientWithMeta<
  T = unknown,
  M = { pagination?: PaginationMeta },
>(
  endpoint: string,
  options?: ApiClientOptions,
): Promise<{ data: T; meta?: M }> {
  return executeApiRequest<T, M>(endpoint, options);
}

export async function apiDownload(
  endpoint: string,
  options?: RequestInit,
): Promise<Blob> {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  const config: RequestInit = {
    ...API_CONFIG.DEFAULT_OPTIONS,
    ...options,
    method: options?.method ?? "GET",
  };
  const basePath = normalizeEndpointPath(endpoint);

  const response = await fetchWithTimeout(url, config);
  let finalResponse = response;

  if (response.status === 401 && !refreshExcludedEndpoints.has(basePath)) {
    const refreshSuccess = await refreshAuthToken();
    if (refreshSuccess) {
      finalResponse = await fetchWithTimeout(url, config);
      if (finalResponse.status === 401) {
        notifyRequiresLogin();
        throw new ApiError(401, "Sesión expirada", { requiresLogin: true });
      }
    } else {
      notifyRequiresLogin();
      throw new ApiError(401, "Sesión expirada", { requiresLogin: true });
    }
  }

  if (!finalResponse.ok) {
    const errorText = await finalResponse.text().catch(() => "");
    const parsed = (() => {
      try {
        return JSON.parse(errorText) as ApiResponse<unknown>;
      } catch {
        return null;
      }
    })();
    throw buildApiError(
      finalResponse.status,
      parsed,
      `No se pudo descargar el archivo (${finalResponse.status})`,
    );
  }

  return finalResponse.blob();
}
