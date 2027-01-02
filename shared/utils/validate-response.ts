import type { ZodType } from "zod";
import { ApiError } from "./api-client";

export function validateResponse<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new ApiError(502, "La API devolvió datos con un formato no válido", {
      code: "INVALID_API_RESPONSE",
    });
  return result.data;
}
