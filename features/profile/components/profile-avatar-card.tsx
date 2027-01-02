"use client";

import Image from "next/image";
import { type ChangeEvent, useRef, useState } from "react";
import { FiCamera, FiCheck, FiCopy, FiTrash2 } from "react-icons/fi";

interface ProfileAvatarCardProps {
  displayName: string;
  initials: string;
  roleLabel: string;
  jobTitle: string;
  email: string;
  avatarUrl: string | null;
  onCopySuccess: (msg: string) => void;
  onCopyError: (msg: string) => void;
  onPhotoFile: (file?: File) => Promise<void>;
  onRequestRemoveAvatar: () => void;
}

export function ProfileAvatarCard({
  displayName,
  initials,
  roleLabel,
  jobTitle,
  email,
  avatarUrl,
  onCopySuccess,
  onCopyError,
  onPhotoFile,
  onRequestRemoveAvatar,
}: ProfileAvatarCardProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    await onPhotoFile(file);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      onCopySuccess("Email copiado");
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      onCopyError("No se pudo copiar el email");
    }
  };

  return (
    <section
      data-card
      aria-label="Identidad y foto de perfil"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingPhoto(true);
      }}
      onDragLeave={() => setIsDraggingPhoto(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingPhoto(false);
        void onPhotoFile(e.dataTransfer.files?.[0]);
      }}
      className={`t-card-deep rounded-[22px] p-5 md:p-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-center transition-shadow min-w-0 ${
        isDraggingPhoto ? "ring-2 ring-(--t-side-accent)" : ""
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => void handleAvatarSelected(e)}
        className="sr-only"
        aria-label="Seleccionar foto de perfil"
      />

      <div className="flex items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="group relative rounded-full size-20 overflow-hidden bg-(--t-side-accent) text-(--t-on-side-accent) flex items-center justify-center ring-2 ring-(--t-line-2) shrink-0 cursor-pointer"
          title="Cambiar foto de perfil"
        >
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={displayName}
              width={80}
              height={80}
              unoptimized={avatarUrl.startsWith("data:")}
              className="size-full object-cover"
            />
          ) : (
            <span className="text-[22px] font-bold tracking-tight">
              {initials}
            </span>
          )}
          <span className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <FiCamera className="size-5" />
          </span>
        </button>

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] leading-tight text-(--t-text) truncate">
              {displayName}
            </h2>
            <span className="t-pill bg-(--t-side-accent) text-(--t-on-side-accent) shrink-0">
              {roleLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-(--t-muted) min-w-0">
            {jobTitle.trim() && (
              <>
                <span className="font-medium text-(--t-text)">
                  {jobTitle.trim()}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="truncate max-w-full">{email}</span>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="inline-flex items-center justify-center rounded-full p-1 text-(--t-muted) hover:text-(--t-text) hover:bg-(--t-hover) transition-colors cursor-pointer shrink-0"
              aria-label="Copiar email"
              title="Copiar email"
            >
              {copiedEmail ? (
                <FiCheck className="size-3.5 text-(--t-good)" />
              ) : (
                <FiCopy className="size-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-start gap-1.5 sm:items-end shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="t-btn-primary h-9 px-4 text-[12.5px]"
          >
            <FiCamera className="size-3.5" />
            {avatarUrl ? "Cambiar foto" : "Subir foto"}
          </button>
          {avatarUrl && (
            <button
              type="button"
              onClick={onRequestRemoveAvatar}
              className="t-btn h-9 px-3.5 text-[12.5px]"
            >
              <FiTrash2 className="size-3.5" />
              Quitar
            </button>
          )}
        </div>
        {!avatarUrl && (
          <p className="text-[11.5px] text-(--t-muted)">
            JPG, PNG o WebP · Máx. 5 MB
          </p>
        )}
      </div>
    </section>
  );
}
