"use client";

import { type ComponentType, type CSSProperties, useId } from "react";
import {
  FiAlertCircle,
  FiCheck,
  FiCreditCard,
  FiDollarSign,
  FiX,
} from "react-icons/fi";
import type { CheckoutItem } from "@/shared/types/commerce.types";
import type { PaymentMethod } from "@/shared/types/orders.types";
import ModalDialog from "@/shared/ui/modal-dialog";
import SuccessScreen from "@/shared/ui/success-screen";
import { moneyToNumber } from "@/shared/utils/money";
import { useProductOrderForm } from "../hooks/use-product-order-form";
import CustomerFormFields from "./customer-form-fields";

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CheckoutItem[];
  onOrderComplete?: () => void;
  onBackToCart?: () => void;
}

const paymentMethods: {
  value: PaymentMethod;
  label: string;
  Icon: ComponentType<{
    className?: string;
    style?: CSSProperties;
    "aria-hidden"?: boolean | "true" | "false";
  }>;
}[] = [
  {
    value: "TRANSFERENCIA",
    label: "Transferencia bancaria",
    Icon: FiCreditCard,
  },
  { value: "TARJETA_CREDITO", label: "Tarjeta de crédito", Icon: FiCreditCard },
  { value: "TARJETA_DEBITO", label: "Tarjeta de débito", Icon: FiCreditCard },
  { value: "EFECTIVO", label: "Efectivo", Icon: FiDollarSign },
];

export default function ProductOrderModal({
  isOpen,
  onClose,
  cart,
  onOrderComplete,
  onBackToCart,
}: OrderModalProps) {
  const titleId = useId();
  const {
    formData,
    errors,
    step,
    orderNumber,
    orderError,
    savedTotal,
    loading,
    error,
    total,
    handleInputChange,
    handleBlur,
    handlePaymentMethodSelect,
    handleContinue,
    handleBack,
    handleConfirmOrder,
  } = useProductOrderForm(isOpen, cart, onOrderComplete);

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      dismissible={!loading}
      ariaLabelledBy={titleId}
      className="w-full max-w-2xl lg:max-w-xl xl:max-w-lg"
    >
      <div
        data-modal="true"
        className="relative w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto rounded-lg sm:rounded-xl lg:rounded-2xl shadow-2xl bg-(--background-secondary)"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between p-2.5 sm:p-3 lg:p-4 border-b shrink-0 border-(--border-color) bg-(--background-secondary)">
          <h2
            id={titleId}
            className="text-sm sm:text-base lg:text-lg font-semibold pr-2 text-(--text)"
          >
            {step === "form" && "Crear orden"}
            {step === "confirm" && "Confirmar orden"}
            {step === "success" && "Orden"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 sm:p-1.5 rounded-lg shrink-0 transition-colors text-(--text-secondary) hover:text-(--text) hover:bg-(--hover-bg)"
            aria-label="Cerrar modal de compra"
          >
            <FiX aria-hidden="true" className="w-4 h-4 sm:w-5" />
          </button>
        </div>

        <div className="p-2.5 sm:p-3 lg:p-4">
          {step === "form" && (
            <div className="p-2 sm:p-2.5 lg:p-3 mb-2.5 sm:mb-3 rounded-lg border border-(--border-color)">
              <h3 className="text-xs sm:text-sm font-semibold mb-1 sm:mb-1.5 text-(--text)">
                Resumen de productos
              </h3>
              <div className="space-y-1 mb-1.5 sm:mb-2">
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex justify-between text-xs text-(--text-secondary)"
                  >
                    <span className="flex-1 truncate mr-2">
                      {item.product.name} x{item.quantity}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      $
                      {(
                        moneyToNumber(item.product.price) * item.quantity
                      ).toLocaleString("es-AR")}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-1.5 sm:pt-2 border-t border-(--border-color)">
                <div className="flex justify-between items-center">
                  <span className="text-xs sm:text-sm font-semibold text-(--text)">
                    Total:
                  </span>
                  <span className="text-sm sm:text-base lg:text-lg font-bold text-(--primary) tabular-nums">
                    ${total.toLocaleString("es-AR")}
                  </span>
                </div>
              </div>
            </div>
          )}

          {orderError && (
            <div
              role="alert"
              aria-live="assertive"
              className="mb-2.5 sm:mb-3 p-2 sm:p-2.5 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
            >
              <div className="flex items-center gap-1.5 sm:gap-2">
                <FiAlertCircle
                  aria-hidden="true"
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                />
                <span className="text-xs sm:text-sm">{orderError}</span>
              </div>
            </div>
          )}

          {step === "form" && (
            <div className="space-y-2.5 sm:space-y-3 lg:space-y-4">
              <CustomerFormFields
                values={formData}
                errors={errors}
                onChange={handleInputChange}
                onBlur={handleBlur}
              />

              <fieldset>
                <legend className="block text-xs sm:text-sm font-semibold mb-2 sm:mb-3 text-(--text)">
                  Método de pago
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                  {paymentMethods.map((method) => {
                    const selected = formData.paymentMethod === method.value;
                    return (
                      <button
                        key={method.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handlePaymentMethodSelect(method.value)}
                        className={`relative h-12.5 sm:h-15 p-2.5 sm:p-3.5 lg:p-4 rounded-lg text-left flex items-center border transition-colors ${
                          selected
                            ? "border-(--primary) bg-blue-600/5"
                            : errors.paymentMethod
                              ? "border-red-500"
                              : "border-(--border-color) hover:border-(--primary)"
                        }`}
                      >
                        <div className="flex items-center gap-2 sm:gap-3 flex-1 pr-6 sm:pr-8 min-w-0">
                          <method.Icon
                            aria-hidden="true"
                            className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-(--primary)"
                          />
                          <span className="text-xs sm:text-sm font-medium leading-tight truncate text-(--text)">
                            {method.label}
                          </span>
                        </div>
                        {selected && (
                          <div className="absolute top-2 sm:top-2.5 right-2 sm:right-2.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0 bg-(--primary)">
                            <FiCheck
                              aria-hidden="true"
                              className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white"
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {errors.paymentMethod && (
                  <p
                    role="alert"
                    className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-red-600 dark:text-red-400"
                  >
                    {errors.paymentMethod}
                  </p>
                )}
              </fieldset>

              <button
                type="button"
                onClick={handleContinue}
                className="w-full py-2 sm:py-2.5 text-white text-xs sm:text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity bg-(--primary)"
              >
                Continuar
              </button>

              {onBackToCart && (
                <button
                  type="button"
                  onClick={onBackToCart}
                  className="w-full py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-lg border bg-transparent transition-colors border-(--border-color) text-(--text) hover:bg-(--hover-bg)"
                >
                  Volver al carrito
                </button>
              )}
            </div>
          )}

          {step === "confirm" && (
            <div className="space-y-2.5 sm:space-y-3 lg:space-y-4">
              <div className="p-2 sm:p-2.5 lg:p-3 rounded-lg border border-(--border-color)">
                <h3 className="text-xs sm:text-sm font-semibold mb-1.5 sm:mb-2 text-(--text)">
                  Resumen de la orden
                </h3>
                <div className="space-y-1 sm:space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-(--text-secondary)">Cliente:</span>
                    <span className="font-medium text-right text-(--text)">
                      {`${formData.customerFirstName} ${formData.customerLastName}`.trim()}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-(--text-secondary)">Celular:</span>
                    <span className="font-medium text-right text-(--text)">
                      {formData.customerPhone}
                    </span>
                  </div>
                  {formData.customerEmail && (
                    <div className="flex justify-between gap-2">
                      <span className="text-(--text-secondary)">Email:</span>
                      <span className="font-medium text-right break-all text-(--text)">
                        {formData.customerEmail}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-(--text-secondary)">Dirección:</span>
                    <span className="font-medium text-right text-(--text)">
                      {formData.customerAddress}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-(--text-secondary)">
                      Método de pago:
                    </span>
                    <span className="font-medium text-right text-(--text)">
                      {
                        paymentMethods.find(
                          (m) => m.value === formData.paymentMethod,
                        )?.label
                      }
                    </span>
                  </div>
                  <div className="pt-1.5 sm:pt-2 mt-1.5 sm:mt-2 border-t flex justify-between border-(--border-color)">
                    <span className="font-semibold text-(--text)">
                      Total a pagar:
                    </span>
                    <span className="text-sm sm:text-base lg:text-lg font-bold text-(--primary) tabular-nums">
                      ${total.toLocaleString("es-AR")}
                    </span>
                  </div>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="p-2 sm:p-2.5 rounded-lg flex items-start gap-1.5 sm:gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"
                >
                  <FiAlertCircle
                    aria-hidden="true"
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5"
                  />
                  <p className="text-xs sm:text-sm text-red-700 dark:text-red-300">
                    {error}
                  </p>
                </div>
              )}

              <div className="mt-1 pt-3 sm:pt-4 border-t border-(--border-color) flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={loading}
                  className="w-full sm:w-auto px-4 py-2 sm:py-2.5 rounded-[10px] text-xs sm:text-sm font-semibold disabled:opacity-50 border bg-transparent transition-colors border-(--border-color) text-(--text) hover:bg-(--hover-bg)"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={handleConfirmOrder}
                  disabled={loading}
                  className="w-full sm:w-auto px-4 py-2 sm:py-2.5 text-white text-xs sm:text-sm font-semibold rounded-[10px] flex items-center justify-center gap-1.5 sm:gap-2 disabled:opacity-50 hover:opacity-90 transition-opacity bg-(--primary)"
                >
                  {loading ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                      />
                      <span className="text-xs sm:text-sm">Procesando...</span>
                    </>
                  ) : (
                    "Confirmar"
                  )}
                </button>
              </div>
            </div>
          )}

          {step === "success" && (
            <SuccessScreen
              title="Orden creada exitosamente"
              referenceNumber={orderNumber}
              referenceLabel="orden"
              total={savedTotal}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
