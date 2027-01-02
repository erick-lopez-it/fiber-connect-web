"use client";

import { useCallback, useEffect, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG, resolveApiAssetUrl } from "@/shared/config/api.config";
import { apiClient } from "@/shared/utils/api-client";

const AVATAR_EVENT = "fc-user-avatar-change";
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_SIZE = 256;
const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function validateAvatarFile(file: File): void {
  if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    throw new Error("Solo se permiten imágenes JPG, PNG o WebP.");
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error("La imagen no debe superar los 5 MB");
  }
}

export interface RemoveAvatarResult {
  removed: boolean;
  remotePersisted: boolean;
  message?: string;
}

const SAFE_DATA_IMAGE_PREFIXES = [
  "data:image/png;",
  "data:image/jpeg;",
  "data:image/webp;",
  "data:image/avif;",
  "data:image/gif;",
];

function isSafeAvatarUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("data:image/")) {
    if (lower.startsWith("data:image/svg")) return false;
    return (
      SAFE_DATA_IMAGE_PREFIXES.some((prefix) => lower.startsWith(prefix)) ||
      /^data:image\/[a-z0-9.+-]+;base64,/i.test(trimmed)
    );
  }
  if (lower.startsWith("https://") || lower.startsWith("http://")) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  return false;
}

function getAvatarStorageKey(userId?: string): string {
  return `fc_user_avatar_${userId || "local"}`;
}

export function readUserAvatar(userId?: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getAvatarStorageKey(userId));
    if (!raw) return null;
    const trimmed = raw.trim();
    return isSafeAvatarUrl(trimmed) ? trimmed : null;
  } catch {
    return null;
  }
}

export async function processAvatarFile(file: File): Promise<string> {
  validateAvatarFile(file);

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("No se pudo procesar la imagen"));
    el.src = dataUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("No se pudo inicializar el editor de imagen");
  }

  const minSide = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = Math.max(0, Math.floor((img.naturalWidth - minSide) / 2));
  const sy = Math.max(0, Math.floor((img.naturalHeight - minSide) / 2));
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

  return canvas.toDataURL("image/webp", 0.86);
}

export function useUserAvatar(userId?: string) {
  const auth = useOptionalSession();
  const remoteAvatar = auth?.user?.image
    ? resolveApiAssetUrl(auth.user.image) || null
    : null;
  const [localAvatarUrl, setLocalAvatarUrl] = useState<string | null>(() =>
    readUserAvatar(userId),
  );

  useEffect(() => {
    const sync = () => setLocalAvatarUrl(readUserAvatar(userId));
    sync();
    window.addEventListener(AVATAR_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AVATAR_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [userId]);

  const setAvatarFromFile = useCallback(
    async (file: File) => {
      validateAvatarFile(file);

      if (auth?.isAuthenticated) {
        const formData = new FormData();
        formData.append("file", file);
        const updated = await apiClient<{ image?: string | null }>(
          API_CONFIG.ENDPOINTS.AUTH.AVATAR,
          {
            method: "POST",
            body: formData,
          },
        );
        const nextUrl = updated.image
          ? resolveApiAssetUrl(updated.image) || null
          : null;
        if (nextUrl) {
          setLocalAvatarUrl(nextUrl);
          await auth.refreshUser();
          return nextUrl;
        }
      }

      const processed = await processAvatarFile(file);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(getAvatarStorageKey(userId), processed);
        window.dispatchEvent(new Event(AVATAR_EVENT));
      }
      setLocalAvatarUrl(processed);
      return processed;
    },
    [auth, userId],
  );

  const removeAvatar = useCallback((): RemoveAvatarResult => {
    const hadLocal = Boolean(localAvatarUrl || readUserAvatar(userId));
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(getAvatarStorageKey(userId));
        window.dispatchEvent(new Event(AVATAR_EVENT));
      } catch {}
    }
    setLocalAvatarUrl(null);

    if (remoteAvatar) {
      return {
        removed: false,
        remotePersisted: true,
        message:
          "La foto está sincronizada en el servidor y no se puede eliminar desde aquí. Podés reemplazarla subiendo una nueva.",
      };
    }

    return {
      removed: hadLocal,
      remotePersisted: false,
    };
  }, [localAvatarUrl, remoteAvatar, userId]);

  return {
    avatarUrl: remoteAvatar ?? localAvatarUrl,
    hasRemoteAvatar: Boolean(remoteAvatar),
    setAvatarFromFile,
    removeAvatar,
  };
}
