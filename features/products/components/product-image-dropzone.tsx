"use client";

import type { RefObject } from "react";
import { useState } from "react";
import { FiUploadCloud } from "react-icons/fi";

interface ProductImageDropzoneProps {
  fileInputRef: RefObject<HTMLInputElement | null>;
  imageFile: File | null;
  onFileSelect: (file: File | null) => void;
}

export default function ProductImageDropzone({
  fileInputRef,
  imageFile,
  onFileSelect,
}: ProductImageDropzoneProps) {
  const [isDraggingImage, setIsDraggingImage] = useState(false);

  return (
    <div>
      <div className="t-field-label">
        <span id="product-image-label">Imagen</span>
        <span id="product-image-optional" className="t-field-optional">
          Opcional
        </span>
      </div>
      <label
        className="t-upload"
        data-dragging={isDraggingImage || undefined}
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDraggingImage(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDraggingImage(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingImage(false);
          onFileSelect(e.dataTransfer.files?.[0] ?? null);
        }}
      >
        <FiUploadCloud className="size-5 text-(--t-muted)" aria-hidden="true" />
        <span className="text-[12.5px] font-medium text-(--t-text)">
          Subí una imagen o arrastrala acá
        </span>
        <span className="text-[11.5px] text-(--t-muted)">
          PNG, JPG o WebP · Máx. 5 MB
        </span>
        <input
          ref={fileInputRef}
          id="product-image-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-labelledby="product-image-label product-image-optional"
          onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
          className="sr-only"
        />
      </label>
      {imageFile && (
        <p className="t-field-help truncate">
          Archivo seleccionado: {imageFile.name}
        </p>
      )}
    </div>
  );
}
