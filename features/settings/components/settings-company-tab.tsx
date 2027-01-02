"use client";

import { useEffect, useState } from "react";
import { FiBriefcase, FiRotateCcw, FiSave, FiSliders } from "react-icons/fi";
import {
  type CompanySettings,
  useCompanySettings,
} from "@/shared/hooks/use-company-settings";
import { getErrorMessage } from "@/shared/utils/error-handler";
import { isValidCellphone } from "@/shared/utils/form-validation";

export interface SettingsCompanyTabProps {
  isSuperAdmin: boolean;
  onSuccess: (title: string) => void;
  onError: (title: string, message: string) => void;
}

interface CompanyFieldProps {
  id: string;
  label: string;
  type?: "text" | "number" | "tel";
  inputMode?: "tel" | "numeric" | "decimal";
  value: string | number;
  disabled: boolean;
  placeholder?: string;
  optional?: boolean;
  min?: number;
  max?: number;
  step?: string;
  className?: string;
  error?: string;
  onChange: (value: string) => void;
}

function CompanyField({
  id,
  label,
  type = "text",
  inputMode,
  value,
  disabled,
  placeholder,
  optional = false,
  min,
  max,
  step,
  className,
  error,
  onChange,
}: CompanyFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="t-field-label">
        <span>{label}</span>
        {optional && <span className="t-field-optional">Opcional</span>}
      </label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className={`t-input w-full ${type === "number" ? "" : "disabled:opacity-65"}`}
      />
      {error && (
        <span role="alert" className="text-(--t-bad) text-xs mt-1 block">
          {error}
        </span>
      )}
    </div>
  );
}

export function SettingsCompanyTab({
  isSuperAdmin,
  onSuccess,
  onError,
}: SettingsCompanyTabProps) {
  const { company: remoteCompany, updateCompany } = useCompanySettings();
  const [company, setCompany] = useState<CompanySettings>(remoteCompany);
  const [isCompanyDirty, setIsCompanyDirty] = useState(false);
  const [companyErrors, setCompanyErrors] = useState<Record<string, string>>(
    {},
  );

  useEffect(() => {
    if (!isCompanyDirty) setCompany(remoteCompany);
  }, [remoteCompany, isCompanyDirty]);

  const updateField = <K extends keyof CompanySettings>(
    field: K,
    value: CompanySettings[K],
  ) => {
    setCompany((prev) => ({ ...prev, [field]: value }));
    setIsCompanyDirty(true);
    if (companyErrors[field]) {
      setCompanyErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateCompany = (): boolean => {
    const next: Record<string, string> = {};
    if (!company.brandName.trim()) next.brandName = "Este campo es obligatorio";
    if (!company.phone.trim()) next.phone = "Este campo es obligatorio";
    else if (!isValidCellphone(company.phone)) {
      next.phone = "Ingresá un celular válido";
    }
    if (
      !Number.isInteger(company.lowStockThreshold) ||
      company.lowStockThreshold < 1 ||
      company.lowStockThreshold > 500
    ) {
      next.lowStockThreshold = "Debe ser un entero entre 1 y 500";
    }
    if (
      !Number.isFinite(company.defaultTaxPercent) ||
      company.defaultTaxPercent < 0 ||
      company.defaultTaxPercent > 100
    ) {
      next.defaultTaxPercent = "Debe ser un porcentaje entre 0 y 100";
    }
    if (
      !Number.isInteger(company.defaultQuoteValidDays) ||
      company.defaultQuoteValidDays < 1 ||
      company.defaultQuoteValidDays > 90
    ) {
      next.defaultQuoteValidDays = "Debe ser un entero entre 1 y 90";
    }
    setCompanyErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin || !validateCompany()) return;
    try {
      await updateCompany({
        brandName: company.brandName.trim(),
        phone: company.phone.trim(),
        address: company.address.trim(),
        lowStockThreshold: company.lowStockThreshold,
        defaultTaxPercent: company.defaultTaxPercent,
        defaultQuoteValidDays: company.defaultQuoteValidDays,
        defaultPaymentTerms: company.defaultPaymentTerms.trim(),
      });
      setIsCompanyDirty(false);
      onSuccess("Configuración guardada");
    } catch (err) {
      onError(
        "Error al guardar",
        getErrorMessage(err, "No se pudo guardar la configuración"),
      );
    }
  };

  const handleDiscardCompany = () => {
    setCompany(remoteCompany);
    setIsCompanyDirty(false);
    setCompanyErrors({});
  };

  return (
    <form
      onSubmit={handleSaveCompany}
      className="@container space-y-3"
      noValidate
    >
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-12">
        <section
          data-card
          className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-5 @2xl:col-span-7"
        >
          <div className="t-chead">
            <span className="t-disc">
              <FiBriefcase className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
                Datos de la empresa
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Referencia para comprobantes, presupuestos y contacto
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CompanyField
              id="cfg-brand"
              label="Nombre de la empresa"
              value={company.brandName}
              disabled={!isSuperAdmin}
              error={companyErrors.brandName}
              onChange={(v) => updateField("brandName", v)}
            />
            <CompanyField
              id="cfg-phone"
              type="tel"
              inputMode="tel"
              label="Celular"
              value={company.phone}
              disabled={!isSuperAdmin}
              error={companyErrors.phone}
              onChange={(v) => updateField("phone", v)}
            />
            <CompanyField
              id="cfg-address"
              className="sm:col-span-2"
              label="Dirección operativa"
              optional
              value={company.address}
              disabled={!isSuperAdmin}
              onChange={(v) => updateField("address", v)}
            />
            <CompanyField
              id="cfg-payment-terms"
              className="sm:col-span-2"
              label="Condiciones de pago predeterminadas"
              optional
              value={company.defaultPaymentTerms}
              disabled={!isSuperAdmin}
              onChange={(v) => updateField("defaultPaymentTerms", v)}
            />
          </div>
        </section>

        <section
          data-card
          className="t-card min-w-0 rounded-[22px] p-4 md:p-5 space-y-5 @2xl:col-span-5"
        >
          <div className="t-chead">
            <span className="t-disc">
              <FiSliders className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-tight text-(--t-text)">
                Valores predeterminados
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Umbrales e impuestos aplicados por defecto
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <CompanyField
              id="cfg-low-stock"
              type="number"
              min={1}
              max={500}
              label="Umbral de stock bajo (unidades)"
              value={company.lowStockThreshold}
              disabled={!isSuperAdmin}
              error={companyErrors.lowStockThreshold}
              onChange={(v) =>
                updateField("lowStockThreshold", Number.parseInt(v || "0", 10))
              }
            />
            <CompanyField
              id="cfg-default-tax"
              type="number"
              min={0}
              max={100}
              step="0.01"
              label="IVA predeterminado (%)"
              value={company.defaultTaxPercent}
              disabled={!isSuperAdmin}
              error={companyErrors.defaultTaxPercent}
              onChange={(v) =>
                updateField("defaultTaxPercent", Number.parseFloat(v || "0"))
              }
            />
            <CompanyField
              id="cfg-valid-days"
              type="number"
              min={1}
              max={90}
              label="Vigencia de presupuestos (días)"
              value={company.defaultQuoteValidDays}
              disabled={!isSuperAdmin}
              error={companyErrors.defaultQuoteValidDays}
              onChange={(v) =>
                updateField(
                  "defaultQuoteValidDays",
                  Number.parseInt(v || "0", 10),
                )
              }
            />
          </div>
        </section>
      </div>

      <div
        data-card
        className="t-card rounded-[22px] px-4 py-3.5 md:px-5 flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-[12.5px] text-(--t-muted)">
          {isSuperAdmin
            ? isCompanyDirty
              ? "Hay cambios sin guardar en la configuración de empresa."
              : "Los datos se aplican automáticamente a nuevos presupuestos y comprobantes."
            : "Solo un Super Admin puede modificar los datos de la empresa."}
        </p>

        {isSuperAdmin && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscardCompany}
              disabled={!isCompanyDirty}
              className="t-btn"
            >
              <FiRotateCcw className="size-4" />
              Descartar
            </button>
            <button
              type="submit"
              disabled={!isCompanyDirty}
              className="t-btn-primary"
            >
              <FiSave className="size-4" />
              Guardar cambios
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
