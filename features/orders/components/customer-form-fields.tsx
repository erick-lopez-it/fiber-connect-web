"use client";

import { type ChangeEvent, type FocusEvent, useId } from "react";
import { FiMail, FiMapPin, FiPhone, FiUser } from "react-icons/fi";

export interface CustomerFormData {
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
}

interface CustomerFormFieldsProps {
  values: CustomerFormData;
  errors: Record<string, string>;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onBlur?: (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onFocus?: (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  showAddress?: boolean;
  addressLabel?: string;
}

export default function CustomerFormFields({
  values,
  errors,
  onChange,
  onBlur,
  onFocus,
  showAddress = true,
  addressLabel = "Dirección",
}: CustomerFormFieldsProps) {
  const errorPrefix = useId();

  const inputBaseClass =
    "customer-input block px-2.5 pb-2.5 pt-4 w-full bg-transparent rounded-lg text-xs sm:text-sm appearance-none peer";

  const labelClass =
    "inline-flex items-center absolute text-xs sm:text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] px-2 peer-focus:px-2 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-1 customer-label pointer-events-none";

  return (
    <div className="space-y-2.5 sm:space-y-3 lg:space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-2.5 lg:gap-3">
        <div>
          <div className="relative">
            <input
              id="customerFirstName"
              name="customerFirstName"
              type="text"
              value={values.customerFirstName}
              onChange={onChange}
              onBlur={onBlur}
              onFocus={onFocus}
              placeholder=" "
              autoComplete="given-name"
              autoCapitalize="words"
              aria-invalid={Boolean(errors.customerFirstName)}
              aria-describedby={
                errors.customerFirstName
                  ? `${errorPrefix}-customerFirstName-error`
                  : undefined
              }
              className={inputBaseClass}
            />
            <label
              htmlFor="customerFirstName"
              className={`${labelClass} bg-(--background-secondary)`}
            >
              <FiUser
                aria-hidden="true"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 me-1.5 text-gray-400"
              />
              Nombre
            </label>
          </div>
          {errors.customerFirstName && (
            <p
              id={`${errorPrefix}-customerFirstName-error`}
              role="alert"
              className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-red-600 dark:text-red-400"
            >
              {errors.customerFirstName}
            </p>
          )}
        </div>

        <div>
          <div className="relative">
            <input
              id="customerLastName"
              name="customerLastName"
              type="text"
              value={values.customerLastName}
              onChange={onChange}
              onBlur={onBlur}
              onFocus={onFocus}
              placeholder=" "
              autoComplete="family-name"
              autoCapitalize="words"
              aria-invalid={Boolean(errors.customerLastName)}
              aria-describedby={
                errors.customerLastName
                  ? `${errorPrefix}-customerLastName-error`
                  : undefined
              }
              className={inputBaseClass}
            />
            <label
              htmlFor="customerLastName"
              className={`${labelClass} bg-(--background-secondary)`}
            >
              <FiUser
                aria-hidden="true"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 me-1.5 text-gray-400"
              />
              Apellido
            </label>
          </div>
          {errors.customerLastName && (
            <p
              id={`${errorPrefix}-customerLastName-error`}
              role="alert"
              className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-red-600 dark:text-red-400"
            >
              {errors.customerLastName}
            </p>
          )}
        </div>
      </div>

      <div>
        <div className="relative">
          <input
            id="customerPhone"
            name="customerPhone"
            type="tel"
            value={values.customerPhone}
            onChange={onChange}
            onBlur={onBlur}
            onFocus={onFocus}
            placeholder=" "
            autoComplete="tel"
            inputMode="tel"
            aria-invalid={Boolean(errors.customerPhone)}
            aria-describedby={
              errors.customerPhone
                ? `${errorPrefix}-customerPhone-error`
                : undefined
            }
            className={inputBaseClass}
          />
          <label
            htmlFor="customerPhone"
            className={`${labelClass} bg-(--background-secondary)`}
          >
            <FiPhone
              aria-hidden="true"
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 me-1.5 text-gray-400"
            />
            Celular
          </label>
        </div>
        {errors.customerPhone && (
          <p
            id={`${errorPrefix}-customerPhone-error`}
            role="alert"
            className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-red-600 dark:text-red-400"
          >
            {errors.customerPhone}
          </p>
        )}
      </div>

      <div>
        <div className="relative">
          <input
            id="customerEmail"
            name="customerEmail"
            type="email"
            value={values.customerEmail}
            onChange={onChange}
            onBlur={onBlur}
            onFocus={onFocus}
            placeholder=" "
            autoComplete="email"
            inputMode="email"
            aria-invalid={Boolean(errors.customerEmail)}
            aria-describedby={
              errors.customerEmail
                ? `${errorPrefix}-customerEmail-error`
                : undefined
            }
            className={inputBaseClass}
          />
          <label
            htmlFor="customerEmail"
            className={`${labelClass} bg-(--background-secondary)`}
          >
            <FiMail
              aria-hidden="true"
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 me-1.5 text-gray-400"
            />
            Email
            <span className="ms-1.5 text-[10px] sm:text-[11px] font-normal text-(--text-secondary)">
              Opcional
            </span>
          </label>
        </div>
        {errors.customerEmail && (
          <p
            id={`${errorPrefix}-customerEmail-error`}
            role="alert"
            className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-red-600 dark:text-red-400"
          >
            {errors.customerEmail}
          </p>
        )}
      </div>

      {showAddress && (
        <div>
          <div className="relative">
            <textarea
              id="customerAddress"
              name="customerAddress"
              value={values.customerAddress}
              onChange={onChange}
              onBlur={onBlur}
              onFocus={onFocus}
              rows={2}
              placeholder=" "
              autoComplete="street-address"
              aria-invalid={Boolean(errors.customerAddress)}
              aria-describedby={
                errors.customerAddress
                  ? `${errorPrefix}-customerAddress-error`
                  : undefined
              }
              className="customer-input customer-textarea block px-2.5 pb-2.5 pt-4 w-full bg-transparent rounded-lg text-xs sm:text-sm resize-none appearance-none peer"
            />
            <label
              htmlFor="customerAddress"
              className={`${labelClass} bg-(--background-secondary)`}
            >
              <FiMapPin
                aria-hidden="true"
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 me-1.5 text-gray-400"
              />
              {addressLabel}
            </label>
          </div>
          {errors.customerAddress && (
            <p
              id={`${errorPrefix}-customerAddress-error`}
              role="alert"
              className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-red-600 dark:text-red-400"
            >
              {errors.customerAddress}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
