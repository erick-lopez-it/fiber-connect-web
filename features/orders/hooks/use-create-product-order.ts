"use client";

import { useRef, useState } from "react";
import { API_CONFIG } from "@/shared/config/api.config";
import { apiClient } from "@/shared/utils/api-client";
import { ERROR_MESSAGES, getErrorMessage } from "@/shared/utils/error-handler";
import type { CreateProductOrderInput, ProductOrder } from "../orders.types";

function generateIdempotencyKey(): string | null {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return null;
}

export const useCreateProductOrder = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRequest = useRef<{
    fingerprint: string;
    key: string | null;
  } | null>(null);

  const createOrder = async (
    orderData: CreateProductOrderInput,
  ): Promise<ProductOrder> => {
    setLoading(true);
    setError(null);
    const fingerprint = JSON.stringify(orderData);
    if (pendingRequest.current?.fingerprint !== fingerprint) {
      pendingRequest.current = {
        fingerprint,
        key: generateIdempotencyKey(),
      };
    }

    const idempotencyKey = pendingRequest.current.key;

    try {
      const order = await apiClient<ProductOrder>(
        API_CONFIG.ENDPOINTS.PRODUCT_CHECKOUT,
        {
          method: "POST",
          body: { type: "PRODUCT", ...orderData },
          ...(idempotencyKey
            ? { headers: { "Idempotency-Key": idempotencyKey } }
            : {}),
        },
      );
      pendingRequest.current = null;
      return order;
    } catch (err) {
      const msg = getErrorMessage(err, ERROR_MESSAGES.CREATE);
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { createOrder, loading, error };
};
