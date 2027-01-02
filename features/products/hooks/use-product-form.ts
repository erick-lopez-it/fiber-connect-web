"use client";

import { useEffect, useRef, useState } from "react";
import { useEntityCustomFieldsForm } from "@/features/custom-fields/hooks/use-entity-custom-fields-form";
import type { Product } from "@/features/products/products.types";
import { productsApi } from "@/features/products/services/products.service";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { validateProductFormField } from "@/shared/utils/form-validation";

export interface ProductFormData {
  name: string;
  sku: string;
  category: string;
  description: string;
  price: string;
  stock: string;
  isActive: boolean;
}

export interface UseProductFormOptions {
  product: Product | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onRefetch: () => Promise<void>;
}

const REQUIRED_FIELDS = ["name", "description", "price", "stock"] as const;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function normalizePriceInput(value: string): string {
  return value.trim().replace(",", ".");
}

function validateField(name: string, value: string): string {
  if (name === "price") {
    return validateProductFormField("price", normalizePriceInput(value));
  }
  if (REQUIRED_FIELDS.includes(name as (typeof REQUIRED_FIELDS)[number])) {
    return validateProductFormField(
      name as (typeof REQUIRED_FIELDS)[number],
      value,
    );
  }
  return "";
}

export function useProductForm({
  product,
  onClose,
  onSuccess,
  onError,
  onRefetch,
}: UseProductFormOptions) {
  const isEditing = !!product;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<ProductFormData>({
    name: product?.name || "",
    sku: product?.sku || "",
    category: product?.category || "",
    description: product?.description || "",
    price: product?.price.toString() || "",
    stock: product?.stock.toString() || "",
    isActive: product?.isActive ?? true,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [categories, setCategories] = useState<string[]>(() =>
    product?.category ? [product.category.trim()] : [],
  );
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const cfForm = useEntityCustomFieldsForm("PRODUCT", product);

  useEffect(() => {
    let active = true;
    productsApi
      .getCategories()
      .then((items) => {
        if (!active) return;
        const merged = [
          ...(Array.isArray(items) ? items : []),
          product?.category ?? "",
        ]
          .map((category) => category.trim())
          .filter(Boolean);
        setCategories(
          Array.from(new Set(merged)).sort((a, b) => a.localeCompare(b, "es")),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [product?.category]);

  const handleImageFile = (file: File | null) => {
    if (!file) return;

    if (
      !ALLOWED_IMAGE_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_TYPES)[number],
      )
    ) {
      onError("Formato no admitido. Subí una imagen PNG, JPG o WebP.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setImageFile(null);
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      onError("La imagen no puede superar los 5 MB");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setImageFile(null);
      return;
    }

    setImageFile(file);
  };

  const handleBlur = (
    e: React.FocusEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const toggleIsActive = () => {
    setFormData((prev) => ({ ...prev, isActive: !prev.isActive }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    for (const field of REQUIRED_FIELDS) {
      const value =
        field === "price"
          ? normalizePriceInput(formData[field])
          : formData[field];
      const error = validateProductFormField(field, value);
      if (error) newErrors[field] = error;
    }

    const cfErrors = cfForm.validate();
    setErrors(newErrors);
    return (
      Object.keys(newErrors).length === 0 && Object.keys(cfErrors).length === 0
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, description: true, price: true, stock: true });
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const trimmedSku = formData.sku.trim();
      const trimmedCategory = formData.category.trim();
      const targetId = product?.id ?? createdProductId;
      const isUpdating = Boolean(targetId);

      const cfPayload = cfForm.buildPayload();
      const payload: Partial<Product> & {
        customFields?: Record<string, unknown>;
      } = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: Number(normalizePriceInput(formData.price)),
        stock: Number(formData.stock),
        isActive: formData.isActive,
        ...(trimmedSku
          ? { sku: trimmedSku }
          : isUpdating && product?.sku
            ? { sku: null }
            : {}),
        ...(trimmedCategory
          ? { category: trimmedCategory }
          : isUpdating && product?.category
            ? { category: null }
            : {}),
        ...(cfPayload ? { customFields: cfPayload } : {}),
      };

      const saved = targetId
        ? await productsApi.update(targetId, payload)
        : await productsApi.create(payload);

      if (!product && !createdProductId) {
        setCreatedProductId(saved.id);
      }

      if (imageFile) {
        try {
          await productsApi.uploadImage(saved.id, imageFile);
        } catch (uploadErr) {
          await onRefetch().catch(() => undefined);
          onError(
            getErrorMessage(
              uploadErr,
              "El producto se guardó, pero falló la subida de la imagen. Podés reintentar sin duplicarlo.",
            ),
          );
          return;
        }
      }

      await onRefetch();
      onClose();
      onSuccess(
        isEditing
          ? "Producto actualizado correctamente"
          : "Producto creado correctamente",
      );
    } catch (err) {
      onError(getErrorMessage(err, "Error al guardar producto"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isEditing,
    fileInputRef,
    formData,
    imageFile,
    categories,
    createdProductId,
    isSubmitting,
    errors,
    cfForm,
    handleImageFile,
    handleBlur,
    handleChange,
    toggleIsActive,
    handleSubmit,
  };
}
