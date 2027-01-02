"use client";

import { useCallback, useEffect, useState } from "react";
import { useOptionalSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { MEDIUM_STOCK_THRESHOLD } from "@/shared/config/app.config";
import { BUSINESS_LOCATION } from "@/shared/config/business.config";
import { apiGet, apiPatch } from "@/shared/utils/api-client";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  readWhatsAppTemplates,
  saveWhatsAppTemplates,
  WHATSAPP_TEMPLATES_EVENT,
  type WhatsAppTemplates,
} from "@/shared/utils/whatsapp-templates";

export interface CompanySettings {
  brandName: string;
  phone: string;
  address: string;
  lowStockThreshold: number;
  defaultTaxPercent: number;
  defaultQuoteValidDays: number;
  defaultPaymentTerms: string;
}

export const COMPANY_SETTINGS_KEY = "fc_company_settings";
const SETTINGS_EVENT = "fc-company-settings-change";

const settingsInFlight = new Map<string, Promise<CompanySettings | null>>();
let settingsFetchedScope: string | null = null;

export const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  brandName: "Fiber Connect",
  phone: "",
  address: BUSINESS_LOCATION,
  lowStockThreshold: MEDIUM_STOCK_THRESHOLD,
  defaultTaxPercent: 0,
  defaultQuoteValidDays: 15,
  defaultPaymentTerms: "",
};

function sanitizeCompanySettings(
  parsed: Partial<CompanySettings> | null | undefined,
  fallback: CompanySettings = DEFAULT_COMPANY_SETTINGS,
): CompanySettings {
  if (!parsed) return fallback;

  const lowStockThreshold =
    typeof parsed.lowStockThreshold === "number" &&
    Number.isFinite(parsed.lowStockThreshold) &&
    parsed.lowStockThreshold >= 1
      ? Math.round(parsed.lowStockThreshold)
      : fallback.lowStockThreshold;

  const defaultTaxPercent =
    typeof parsed.defaultTaxPercent === "number" &&
    Number.isFinite(parsed.defaultTaxPercent) &&
    parsed.defaultTaxPercent >= 0 &&
    parsed.defaultTaxPercent <= 100
      ? parsed.defaultTaxPercent
      : fallback.defaultTaxPercent;

  const defaultQuoteValidDays =
    typeof parsed.defaultQuoteValidDays === "number" &&
    Number.isFinite(parsed.defaultQuoteValidDays) &&
    parsed.defaultQuoteValidDays >= 1
      ? Math.round(parsed.defaultQuoteValidDays)
      : fallback.defaultQuoteValidDays;

  return {
    brandName:
      typeof parsed.brandName === "string"
        ? parsed.brandName
        : fallback.brandName,
    phone: typeof parsed.phone === "string" ? parsed.phone : fallback.phone,
    address:
      typeof parsed.address === "string" ? parsed.address : fallback.address,
    lowStockThreshold,
    defaultTaxPercent,
    defaultQuoteValidDays,
    defaultPaymentTerms:
      typeof parsed.defaultPaymentTerms === "string"
        ? parsed.defaultPaymentTerms
        : fallback.defaultPaymentTerms,
  };
}

export function readCompanySettings(): CompanySettings {
  if (typeof window === "undefined") return DEFAULT_COMPANY_SETTINGS;
  try {
    const raw = window.localStorage.getItem(COMPANY_SETTINGS_KEY);
    if (!raw) return DEFAULT_COMPANY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CompanySettings>;
    return sanitizeCompanySettings(parsed, DEFAULT_COMPANY_SETTINGS);
  } catch {
    return DEFAULT_COMPANY_SETTINGS;
  }
}

export function saveCompanySettings(next: CompanySettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {}
}

export function useCompanySettings() {
  const session = useOptionalSession();
  const [company, setCompany] = useState<CompanySettings>(readCompanySettings);
  const [templates, setTemplates] = useState<WhatsAppTemplates>(
    readWhatsAppTemplates,
  );

  useEffect(() => {
    const sync = () => {
      setCompany(readCompanySettings());
      setTemplates(readWhatsAppTemplates());
    };
    window.addEventListener(SETTINGS_EVENT, sync);
    window.addEventListener(WHATSAPP_TEMPLATES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, sync);
      window.removeEventListener(WHATSAPP_TEMPLATES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const isAuthenticated = Boolean(session?.isAuthenticated);
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    const scope = isAuthenticated && userId ? `auth:${userId}` : "public";
    if (settingsFetchedScope === scope) return;

    let active = true;
    let inFlight = settingsInFlight.get(scope);
    if (!inFlight) {
      const endpoint = isAuthenticated
        ? API_CONFIG.ENDPOINTS.SETTINGS
        : API_CONFIG.ENDPOINTS.SETTINGS_PUBLIC;

      inFlight = apiGet<Partial<CompanySettings>>(
        endpoint,
        isAuthenticated
          ? undefined
          : { credentials: "omit", skipAuthRefresh: true },
      )
        .then((remote) => {
          if (!remote) return null;
          const merged = sanitizeCompanySettings(remote, readCompanySettings());
          settingsFetchedScope = scope;
          saveCompanySettings(merged);
          return merged;
        })
        .catch(() => null)
        .finally(() => {
          settingsInFlight.delete(scope);
        });

      settingsInFlight.set(scope, inFlight);
    }

    void inFlight.then((merged) => {
      if (active && merged) {
        setCompany(merged);
      }
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated, userId]);

  const updateCompany = useCallback(
    async (next: CompanySettings) => {
      const normalized: CompanySettings = {
        brandName: next.brandName.trim(),
        phone: next.phone.trim(),
        address: next.address.trim(),
        lowStockThreshold: next.lowStockThreshold,
        defaultTaxPercent: next.defaultTaxPercent,
        defaultQuoteValidDays: next.defaultQuoteValidDays,
        defaultPaymentTerms: next.defaultPaymentTerms.trim(),
      };

      if (session?.isAuthenticated) {
        const payload: CompanySettings = {
          brandName: normalized.brandName,
          phone: normalized.phone,
          address: normalized.address,
          lowStockThreshold: normalized.lowStockThreshold,
          defaultTaxPercent: normalized.defaultTaxPercent,
          defaultQuoteValidDays: normalized.defaultQuoteValidDays,
          defaultPaymentTerms: normalized.defaultPaymentTerms,
        };
        const updated = await apiPatch<Partial<CompanySettings>>(
          API_CONFIG.ENDPOINTS.SETTINGS,
          payload,
        );
        const merged = sanitizeCompanySettings(updated, normalized);
        setCompany(merged);
        saveCompanySettings(merged);
        return;
      }
      setCompany(normalized);
      saveCompanySettings(normalized);
    },
    [session?.isAuthenticated],
  );

  const updateTemplates = useCallback((next: WhatsAppTemplates) => {
    setTemplates(next);
    saveWhatsAppTemplates(next);
  }, []);

  const resetTemplates = useCallback(() => {
    setTemplates(DEFAULT_WHATSAPP_TEMPLATES);
    saveWhatsAppTemplates(DEFAULT_WHATSAPP_TEMPLATES);
  }, []);

  return {
    company,
    templates,
    updateCompany,
    updateTemplates,
    resetTemplates,
  };
}
