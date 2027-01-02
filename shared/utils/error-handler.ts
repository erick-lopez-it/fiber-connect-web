import { ApiError } from "@/shared/utils/api-client";

const HTTP_ERROR_MESSAGES: Record<number, string> = {
  400: "Datos inválidos",
  401: "Sesión no autorizada",
  403: "Sin permisos para esta acción",
  404: "Recurso no encontrado",
  409: "Conflicto con un registro existente",
  422: "Revisá los campos ingresados",
  429: "Demasiadas solicitudes, esperá un momento",
  500: "Error interno del servidor",
  502: "No pudimos conectar con el servidor",
  503: "Servicio no disponible",
};

export const ERROR_MESSAGES = {
  FETCH: "Error al cargar los datos",
  CREATE: "Error al crear el recurso",
  UPDATE: "Error al actualizar el recurso",
  DELETE: "Error al eliminar el recurso",
  NETWORK: "Sin conexión con el servidor",
  UNKNOWN: "Ocurrió un error inesperado",
} as const;

export function getErrorMessage(
  error: unknown,
  defaultMessage: string = ERROR_MESSAGES.UNKNOWN,
): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 0 || error.details?.networkError) {
      return ERROR_MESSAGES.NETWORK;
    }

    const passThroughStatusCodes = new Set([400, 401, 403, 404, 409, 422, 429]);
    const genericApiMessages = new Set([
      "Error en la petición",
      "La petición falló después de renovar la sesión",
      "Sesión expirada",
    ]);

    if (
      passThroughStatusCodes.has(error.statusCode) &&
      error.message &&
      !genericApiMessages.has(error.message)
    ) {
      return error.message;
    }

    return HTTP_ERROR_MESSAGES[error.statusCode] || defaultMessage;
  }

  if (error instanceof Error) {
    const errorMessage = error.message.toLowerCase();
    if (
      errorMessage.includes("failed to fetch") ||
      errorMessage.includes("networkerror") ||
      errorMessage.includes("network") ||
      errorMessage.includes("timeout") ||
      errorMessage.includes("err_connection_refused") ||
      errorMessage.includes("err_connection_reset") ||
      errorMessage.includes("no se pudo conectar")
    ) {
      return ERROR_MESSAGES.NETWORK;
    }
    if (error.message && error.message !== "Error desconocido") {
      return error.message;
    }
  }

  if (typeof error === "string") {
    return error;
  }

  return defaultMessage;
}
