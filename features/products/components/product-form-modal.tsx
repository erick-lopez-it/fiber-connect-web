"use client";

import { useId } from "react";
import { FiX } from "react-icons/fi";
import CustomFieldsEditor from "@/features/custom-fields/components/custom-fields-editor";
import ProductImageDropzone from "@/features/products/components/product-image-dropzone";
import { useProductForm } from "@/features/products/hooks/use-product-form";
import type { Product } from "@/features/products/products.types";
import ModalDialog from "@/shared/ui/modal-dialog";

interface ProductFormModalProps {
  product: Product | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onRefetch: () => Promise<void>;
}

export default function ProductFormModal({
  product,
  onClose,
  onSuccess,
  onError,
  onRefetch,
}: ProductFormModalProps) {
  const titleId = useId();
  const {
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
  } = useProductForm({ product, onClose, onSuccess, onError, onRefetch });

  return (
    <ModalDialog
      isOpen
      onClose={onClose}
      dismissible={!isSubmitting}
      ariaLabelledBy={titleId}
      className="w-full max-w-md"
    >
      <div className="modal-container relative p-6 w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2
            id={titleId}
            className="text-[20px] font-semibold tracking-[-0.015em] text-(--t-text)"
          >
            {isEditing ? "Editar producto" : "Nuevo producto"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[10px] flex items-center justify-center text-(--t-muted) transition-colors size-8 hover:text-(--t-text) hover:bg-(--t-card-2)"
            aria-label="Cerrar formulario de producto"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="product-name" className="t-field-label">
              Nombre
            </label>
            <input
              id="product-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onBlur={handleBlur}
              required
              aria-required="true"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "product-name-error" : undefined}
              className="t-input w-full"
            />
            {errors.name && (
              <span
                id="product-name-error"
                role="alert"
                className="text-(--t-bad) text-xs mt-1 block"
              >
                {errors.name}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="product-description" className="t-field-label">
              Descripción
            </label>
            <textarea
              id="product-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              required
              aria-required="true"
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? "product-desc-error" : undefined
              }
              className="t-textarea w-full resize-none"
              rows={3}
            />
            {errors.description && (
              <span
                id="product-desc-error"
                role="alert"
                className="text-(--t-bad) text-xs mt-1 block"
              >
                {errors.description}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="product-price" className="t-field-label">
                Precio
              </label>
              <div className="t-input-group">
                <span aria-hidden="true" className="t-input-affix">
                  $
                </span>
                <input
                  id="product-price"
                  type="text"
                  inputMode="decimal"
                  name="price"
                  placeholder="0,00"
                  value={formData.price}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  aria-required="true"
                  aria-invalid={!!errors.price}
                  aria-describedby={
                    errors.price ? "product-price-error" : undefined
                  }
                  className="t-input-group-field"
                />
              </div>
              {errors.price && (
                <span
                  id="product-price-error"
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {errors.price}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="product-stock" className="t-field-label">
                Stock
              </label>
              <input
                id="product-stock"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                name="stock"
                placeholder="0"
                value={formData.stock}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                aria-required="true"
                aria-invalid={!!errors.stock}
                aria-describedby={
                  errors.stock ? "product-stock-error" : undefined
                }
                className="t-input w-full tabular-nums"
              />
              {errors.stock && (
                <span
                  id="product-stock-error"
                  role="alert"
                  className="text-(--t-bad) text-xs mt-1 block"
                >
                  {errors.stock}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="product-sku" className="t-field-label">
                <span>SKU</span>
                <span className="t-field-optional">Opcional</span>
              </label>
              <input
                id="product-sku"
                type="text"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                aria-describedby="product-sku-help"
                className="t-input w-full"
              />
              <p id="product-sku-help" className="t-field-help">
                Código interno único
              </p>
            </div>

            <div>
              <label htmlFor="product-category" className="t-field-label">
                <span>Categoría</span>
                <span className="t-field-optional">Opcional</span>
              </label>
              <select
                id="product-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="t-select custom-select w-full"
              >
                <option value="">Seleccionar categoría</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ProductImageDropzone
            fileInputRef={fileInputRef}
            imageFile={imageFile}
            onFileSelect={handleImageFile}
          />

          <CustomFieldsEditor
            entity="PRODUCT"
            definitions={cfForm.definitions}
            values={cfForm.values}
            onChange={cfForm.updateValues}
            errors={cfForm.errors}
            compact
          />

          <div className="t-toggle-box">
            <label
              htmlFor="isActive"
              className="text-[13.5px] font-semibold text-(--t-text) cursor-pointer"
            >
              Producto activo
            </label>
            <button
              type="button"
              id="isActive"
              role="switch"
              aria-checked={formData.isActive}
              data-checked={formData.isActive}
              onClick={toggleIsActive}
              className="t-switch"
            >
              <span className="t-switch-thumb" />
            </button>
          </div>

          <div className="t-modal-footer">
            <button type="button" onClick={onClose} className="t-btn">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="t-btn-primary disabled:opacity-50"
            >
              {isSubmitting
                ? "Guardando..."
                : createdProductId
                  ? "Reintentar"
                  : isEditing
                    ? "Guardar cambios"
                    : "Crear producto"}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
