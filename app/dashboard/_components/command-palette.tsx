"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiArrowRight,
  FiBox,
  FiCompass,
  FiFileText,
  FiHelpCircle,
  FiSearch,
  FiShoppingBag,
  FiTool,
  FiUser,
} from "react-icons/fi";
import { getVisibleNavItems } from "@/app/dashboard/_components/sidebar";
import { getPermissionIdForHref } from "@/shared/auth/permissions";
import { useSession } from "@/shared/auth/session-context";
import { useRolePermissions } from "@/shared/auth/use-role-permissions";
import { API_CONFIG } from "@/shared/config/api.config";
import ModalDialog from "@/shared/ui/modal-dialog";
import { apiGet } from "@/shared/utils/api-client";

interface SearchApiResponse {
  query: string;
  orders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    status: string;
    total: number;
    type: string;
  }>;
  products: Array<{
    id: string;
    name: string;
    sku: string | null;
    price: number;
    stock: number;
    isActive: boolean;
  }>;
  services: Array<{
    id: string;
    name: string;
    category: string | null;
    isActive: boolean;
  }>;
  customers: Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
  }>;
  quotes: Array<{
    id: string;
    quoteNumber: string;
    title: string;
    customerName: string;
    status: string;
    total: number;
  }>;
}

interface FinderItem {
  id: string;
  section:
    | "IR A"
    | "ACCIONES"
    | "ÓRDENES"
    | "PRODUCTOS"
    | "SERVICIOS"
    | "CLIENTES"
    | "PRESUPUESTOS";
  title: string;
  subtitle: string;
  href?: string;
  action?: "shortcuts" | "help";
  icon: "nav" | "product" | "order" | "service" | "customer" | "quote" | "help";
}

const SECTION_LABELS: Record<FinderItem["section"], string> = {
  "IR A": "Ir a",
  ACCIONES: "Acciones",
  ÓRDENES: "Órdenes",
  PRODUCTOS: "Productos",
  SERVICIOS: "Servicios",
  CLIENTES: "Clientes",
  PRESUPUESTOS: "Presupuestos",
};

const NAV_SUBTITLES: Record<string, string> = {
  "/dashboard/contact": "Bandeja de consultas y mensajes de contacto",
  "/dashboard/datasets": "Tablas dinámicas, registros y métricas",
  "/dashboard/imports": "Importar archivos CSV y gestionar lotes",
  "/dashboard/custom-fields": "Campos personalizados por entidad",
  "/dashboard/webhooks": "Endpoints salientes, eventos y entregas",
};

interface DashboardCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenShortcuts: () => void;
  onOpenHelp: () => void;
}

export default function DashboardCommandPalette(
  props: DashboardCommandPaletteProps,
) {
  if (!props.isOpen) return null;
  return <DashboardCommandPaletteDialog {...props} />;
}

function DashboardCommandPaletteDialog({
  isOpen,
  onClose,
  onOpenShortcuts,
  onOpenHelp,
}: DashboardCommandPaletteProps) {
  const router = useRouter();
  const { user } = useSession();
  const { canAccess } = useRolePermissions();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [remoteResults, setRemoteResults] = useState<SearchApiResponse | null>(
    null,
  );
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActiveIndex(0);
      setRemoteResults(null);
      setSearchError(null);
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setRemoteResults(null);
      setSearchError(null);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    setSearchError(null);
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ q: clean, limit: "6" });
      apiGet<SearchApiResponse>(
        `${API_CONFIG.ENDPOINTS.SEARCH}?${params.toString()}`,
        { signal: controller.signal },
      )
        .then((res) => {
          setRemoteResults(res);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setRemoteResults(null);
            setSearchError(
              "No se pudo completar la búsqueda. Intentá nuevamente.",
            );
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearching(false);
          }
        });
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const items = useMemo<FinderItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: FinderItem[] = [];

    for (const nav of getVisibleNavItems(user)) {
      const permId = getPermissionIdForHref(nav.href);
      if (permId && !canAccess(user?.role, permId)) continue;
      list.push({
        id: `nav-${nav.href}`,
        section: "IR A",
        title: nav.label,
        subtitle: NAV_SUBTITLES[nav.href] ?? `Ir a ${nav.label.toLowerCase()}`,
        href: nav.href,
        icon: "nav",
      });
    }

    if (canAccess(user?.role, "quotes")) {
      list.push({
        id: "act-new-quote",
        section: "ACCIONES",
        title: "Nuevo presupuesto",
        subtitle: "Crear un nuevo presupuesto",
        href: "/dashboard/quotes?new=1",
        icon: "quote",
      });
    }

    list.push(
      {
        id: "act-settings",
        section: "IR A",
        title: "Configuración",
        subtitle: "Empresa, perfil, apariencia y datos",
        href: "/dashboard/settings",
        icon: "nav",
      },
      {
        id: "act-profile",
        section: "IR A",
        title: "Mi perfil",
        subtitle: "Datos personales y contraseña",
        href: "/dashboard/profile",
        icon: "nav",
      },
      ...(user?.role === "SUPER_ADMIN"
        ? [
            {
              id: "act-users",
              section: "IR A" as const,
              title: "Usuarios y roles",
              subtitle: "Gestionar equipo y permisos",
              href: "/dashboard/settings?tab=team",
              icon: "nav" as const,
            },
          ]
        : []),
      {
        id: "act-shortcuts",
        section: "ACCIONES",
        title: "Atajos de teclado",
        subtitle: "Ver lista de atajos rápidos (?)",
        action: "shortcuts",
        icon: "help",
      },
      {
        id: "act-help",
        section: "ACCIONES",
        title: "Centro de ayuda",
        subtitle: "Guía del panel administrativo",
        action: "help",
        icon: "help",
      },
    );

    if (!q) return list.slice(0, 18);

    const matchedStatic = list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q),
    );

    const apiItems: FinderItem[] = [];
    if (remoteResults) {
      if (canAccess(user?.role, "orders")) {
        for (const order of remoteResults.orders) {
          apiItems.push({
            id: `ord-${order.id}`,
            section: "ÓRDENES",
            title: `#${order.orderNumber} · ${order.customerName}`,
            subtitle: `$${Number(order.total).toLocaleString("es-AR")} · ${order.type === "PRODUCT" ? "Producto" : "Servicio"}`,
            href: `/dashboard/orders?search=${encodeURIComponent(order.orderNumber)}`,
            icon: "order",
          });
        }
      }
      if (canAccess(user?.role, "products")) {
        for (const product of remoteResults.products) {
          apiItems.push({
            id: `prod-${product.id}`,
            section: "PRODUCTOS",
            title: product.name,
            subtitle: `Stock: ${product.stock} · $${Number(product.price).toLocaleString("es-AR")}`,
            href: `/dashboard/products?search=${encodeURIComponent(product.name)}`,
            icon: "product",
          });
        }
      }
      if (canAccess(user?.role, "services")) {
        for (const service of remoteResults.services) {
          apiItems.push({
            id: `svc-${service.id}`,
            section: "SERVICIOS",
            title: service.name,
            subtitle: service.category || "Servicio técnico",
            href: "/dashboard/services",
            icon: "service",
          });
        }
      }
      if (canAccess(user?.role, "customers_whatsapp")) {
        for (const customer of remoteResults.customers) {
          apiItems.push({
            id: `cust-${customer.id}`,
            section: "CLIENTES",
            title: customer.name,
            subtitle: `${customer.phone}${customer.email ? ` · ${customer.email}` : ""}`,
            href: "/dashboard/customers",
            icon: "customer",
          });
        }
      }
      if (canAccess(user?.role, "quotes")) {
        for (const quote of remoteResults.quotes) {
          apiItems.push({
            id: `quote-${quote.id}`,
            section: "PRESUPUESTOS",
            title: `#${quote.quoteNumber} · ${quote.title}`,
            subtitle: `${quote.customerName} · $${Number(quote.total).toLocaleString("es-AR")}`,
            href: "/dashboard/quotes",
            icon: "quote",
          });
        }
      }
    }

    return [...apiItems, ...matchedStatic].slice(0, 18);
  }, [query, user, canAccess, remoteResults]);

  const safeActiveIndex =
    items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

  const listboxId = "command-palette-listbox";
  const getOptionId = (id: string) =>
    `command-palette-option-${id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const getSectionHeadingId = (section: string) =>
    `command-palette-section-${section.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const activeOption = items[safeActiveIndex];
  const activeDescendantId = activeOption
    ? getOptionId(activeOption.id)
    : undefined;
  const statusAnnouncement = searching
    ? "Buscando resultados…"
    : items.length === 0
      ? query.trim()
        ? `Sin resultados para ${query.trim()}`
        : "Sin resultados"
      : `${items.length} ${items.length === 1 ? "resultado disponible" : "resultados disponibles"}`;

  const handleSelect = (item: FinderItem) => {
    onClose();
    if (item.action === "shortcuts") {
      onOpenShortcuts();
      return;
    }
    if (item.action === "help") {
      onOpenHelp();
      return;
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = items[safeActiveIndex];
      if (target) handleSelect(target);
    }
  };

  const sections = Array.from(new Set(items.map((item) => item.section)));

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      ariaLabel="Buscador rápido"
      className="w-[calc(100vw-20px)] max-w-[580px] mt-3 sm:mt-[10vh] mb-auto"
    >
      <div className="relative flex flex-col max-h-[min(80dvh,560px)] w-full rounded-[24px] bg-(--t-card) text-(--t-text) shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] overflow-hidden">
        <div className="flex shrink-0 items-center gap-3 px-4 h-14 border-b border-(--t-line)">
          <FiSearch className="text-(--t-muted) shrink-0 size-4.5" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeDescendantId}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            aria-label="Buscar en el panel"
            placeholder="Buscar productos, órdenes, clientes, páginas…"
            className="flex-1 min-w-0 w-full bg-transparent py-1 text-[15px] font-medium text-(--t-text) placeholder:text-(--t-muted) outline-none focus:outline-none focus-visible:outline-none"
          />
          {searching && (
            <span className="shrink-0 text-[11px] font-medium text-(--t-muted)">
              Buscando…
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 px-2 py-1 rounded-lg bg-(--t-card-2) text-[11px] font-semibold text-(--t-muted) hover:text-(--t-text) cursor-pointer"
          >
            esc
          </button>
        </div>

        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {statusAnnouncement}
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1.5"
        >
          {searchError && (
            <div
              role="alert"
              className="mx-1 rounded-xl border border-(--t-bad)/30 bg-(--t-bad-soft) px-3.5 py-2.5 text-[12.5px] font-medium text-(--t-bad)"
            >
              {searchError}
            </div>
          )}
          {items.length === 0 ? (
            !searchError || searching ? (
              <div className="py-10 text-center text-[13.5px] text-(--t-muted)">
                {searching
                  ? "Buscando resultados…"
                  : `Sin resultados para “${query}”`}
              </div>
            ) : null
          ) : (
            sections.map((section) => {
              const sectionItems = items.filter((i) => i.section === section);
              const sectionHeadingId = getSectionHeadingId(section);
              return (
                <fieldset
                  key={section}
                  aria-labelledby={sectionHeadingId}
                  className="space-y-0.5 border-0 p-0 m-0 min-w-0"
                >
                  <p
                    id={sectionHeadingId}
                    className="px-3 pt-2 pb-1 text-[11.5px] font-semibold text-(--t-muted)"
                  >
                    {SECTION_LABELS[section]}
                  </p>
                  {sectionItems.map((item) => {
                    const globalIndex = items.findIndex(
                      (x) => x.id === item.id,
                    );
                    const isActive = globalIndex === safeActiveIndex;
                    return (
                      <button
                        key={item.id}
                        id={getOptionId(item.id)}
                        role="option"
                        aria-selected={isActive}
                        type="button"
                        onMouseEnter={() => setActiveIndex(globalIndex)}
                        onClick={() => handleSelect(item)}
                        className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-left transition-colors cursor-pointer ${
                          isActive ? "bg-(--t-card-2)" : "hover:bg-(--t-card-2)"
                        }`}
                      >
                        <span
                          className={`rounded-full flex items-center justify-center shrink-0 size-9 text-(--t-text) ${
                            isActive ? "bg-(--t-card)" : "bg-(--t-card-2)"
                          }`}
                        >
                          {item.icon === "nav" && (
                            <FiCompass className="size-4" />
                          )}
                          {item.icon === "product" && (
                            <FiBox className="size-4" />
                          )}
                          {item.icon === "order" && (
                            <FiShoppingBag className="size-4" />
                          )}
                          {item.icon === "service" && (
                            <FiTool className="size-4" />
                          )}
                          {item.icon === "customer" && (
                            <FiUser className="size-4" />
                          )}
                          {item.icon === "quote" && (
                            <FiFileText className="size-4" />
                          )}
                          {item.icon === "help" && (
                            <FiHelpCircle className="size-4" />
                          )}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13.5px] font-semibold text-(--t-text) truncate">
                            {item.title}
                          </p>
                          <p className="text-[12px] text-(--t-muted) truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <FiArrowRight className="text-(--t-muted) shrink-0 size-4" />
                      </button>
                    );
                  })}
                </fieldset>
              );
            })
          )}
        </div>

        <div className="hidden sm:flex shrink-0 items-center justify-between px-4 py-2.5 border-t border-(--t-line) text-[11.5px] text-(--t-muted)">
          <span>↑↓ mover · ↵ abrir · esc cerrar</span>
          <span>⌘K</span>
        </div>
      </div>
    </ModalDialog>
  );
}
