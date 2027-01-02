"use client";

import {
  type ChangeEvent,
  type FocusEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CheckoutItem } from "@/shared/types/commerce.types";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { extractValidationErrors } from "@/shared/utils/form-validation";
import { moneyToNumber } from "@/shared/utils/money";
import type { CustomerFormData } from "../components/customer-form-fields";
import { productOrderFormSchema } from "../orders.schemas";
import type { CreateProductOrderInput, PaymentMethod } from "../orders.types";
import { useCreateProductOrder } from "./use-create-product-order";

export interface ProductOrderFormData extends CustomerFormData {
  paymentMethod: PaymentMethod | "";
}

const DEFAULT_FORM_DATA: ProductOrderFormData = {
  customerFirstName: "",
  customerLastName: "",
  customerPhone: "",
  customerEmail: "",
  customerAddress: "",
  paymentMethod: "",
};

type Step = "form" | "confirm" | "success";

export function useProductOrderForm(
  isOpen: boolean,
  cart: CheckoutItem[],
  onOrderComplete?: () => void,
) {
  const { createOrder, loading, error } = useCreateProductOrder();

  const [formData, setFormData] = useState(DEFAULT_FORM_DATA);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [step, setStep] = useState<Step>("form");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderError, setOrderError] = useState<string | null>(null);
  const [savedTotal, setSavedTotal] = useState(0);

  const prevIsOpenRef = useRef(isOpen);

  useEffect(() => {
    if (prevIsOpenRef.current && !isOpen) {
      setFormData(DEFAULT_FORM_DATA);
      setErrors({});
      setTouched({});
      setStep("form");
      setOrderNumber("");
      setOrderError(null);
      setSavedTotal(0);
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen]);

  const total = cart.reduce(
    (sum, item) => sum + moneyToNumber(item.product.price) * item.quantity,
    0,
  );

  const validateSingleField = useCallback(
    (name: string, currentData: ProductOrderFormData) => {
      const dataToValidate = {
        customerFirstName: (currentData.customerFirstName || "").trim(),
        customerLastName: (currentData.customerLastName || "").trim(),
        customerPhone: (currentData.customerPhone || "").replace(/\s/g, ""),
        customerEmail: currentData.customerEmail || "",
        customerAddress: (currentData.customerAddress || "").trim(),
        paymentMethod: currentData.paymentMethod || "",
      };

      const result = productOrderFormSchema.safeParse(dataToValidate);
      if (!result.success) {
        const fieldIssue = result.error.issues.find((i) => i.path[0] === name);
        return fieldIssue?.message ?? "";
      }
      return "";
    },
    [],
  );

  const handleBlur = useCallback(
    (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name } = e.target;
      setTouched((prev) => ({ ...prev, [name]: true }));
      const errorMsg = validateSingleField(name, formData);
      setErrors((prev) => ({ ...prev, [name]: errorMsg }));
    },
    [formData, validateSingleField],
  );

  const handleInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      const newData = {
        ...formData,
        [name]: name === "customerPhone" ? value.replace(/\D/g, "") : value,
      };
      setFormData(newData);

      if (touched[name]) {
        const errorMsg = validateSingleField(name, newData);
        setErrors((prev) => ({ ...prev, [name]: errorMsg }));
      }
    },
    [formData, touched, validateSingleField],
  );

  const handlePaymentMethodSelect = useCallback((method: PaymentMethod) => {
    setFormData((prev) => ({ ...prev, paymentMethod: method }));
    setErrors((prev) => ({ ...prev, paymentMethod: "" }));
  }, []);

  const validateForm = useCallback(() => {
    const validation = productOrderFormSchema.safeParse({
      customerFirstName: (formData.customerFirstName || "").trim(),
      customerLastName: (formData.customerLastName || "").trim(),
      customerPhone: (formData.customerPhone || "").replace(/\s/g, ""),
      customerEmail: formData.customerEmail || "",
      customerAddress: (formData.customerAddress || "").trim(),
      paymentMethod: formData.paymentMethod || "",
    });

    if (!validation.success) {
      const newErrors = extractValidationErrors(validation.error);
      setErrors(newErrors);
      const newTouched: Record<string, boolean> = {};
      Object.keys(newErrors).forEach((k) => {
        newTouched[k] = true;
      });
      setTouched((prev) => ({ ...prev, ...newTouched }));
      return false;
    }
    setErrors({});
    return true;
  }, [formData]);

  const handleContinue = useCallback(() => {
    if (validateForm()) setStep("confirm");
  }, [validateForm]);

  const handleBack = useCallback(() => {
    setStep("form");
  }, []);

  const handleConfirmOrder = useCallback(async () => {
    setSavedTotal(total);
    if (
      !formData.customerFirstName ||
      !formData.customerLastName ||
      !formData.customerPhone ||
      !formData.paymentMethod
    ) {
      setOrderError("Por favor completa todos los campos requeridos");
      setStep("form");
      return;
    }

    try {
      const orderData: CreateProductOrderInput = {
        customerName:
          `${formData.customerFirstName} ${formData.customerLastName}`.trim(),
        customerPhone: formData.customerPhone,
        customerEmail: formData.customerEmail || undefined,
        customerAddress: formData.customerAddress || undefined,
        paymentMethod: formData.paymentMethod as PaymentMethod,
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      };

      const order = await createOrder(orderData);
      setSavedTotal(moneyToNumber(order.total));
      setOrderNumber(order.orderNumber);
      setStep("success");
      onOrderComplete?.();
    } catch (err) {
      setOrderError(
        getErrorMessage(err, "Error al crear la orden. Intenta de nuevo."),
      );
      setStep("form");
    }
  }, [total, formData, cart, createOrder, onOrderComplete]);

  return {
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
  };
}
