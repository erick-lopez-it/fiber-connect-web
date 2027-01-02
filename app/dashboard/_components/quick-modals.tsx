"use client";

import Link from "next/link";
import { useId } from "react";
import {
  FiBookOpen,
  FiCompass,
  FiPackage,
  FiShield,
  FiShoppingBag,
  FiTool,
  FiX,
} from "react-icons/fi";
import ModalDialog from "@/shared/ui/modal-dialog";

interface QuickModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: "Navegación y acciones rápidas",
    items: [
      {
        label: "Abrir buscador rápido",
        desc: "Buscar productos, órdenes o saltar a una sección",
        keys: ["⌘", "K"],
      },
      {
        label: "Colapsar o expandir menú lateral",
        desc: "Alternar entre barra completa e íconos",
        keys: ["["],
      },
      {
        label: "Crear nuevo producto",
        desc: "Ir al catálogo con el formulario abierto",
        keys: ["N"],
      },
      {
        label: "Ver atajos de teclado",
        desc: "Abrir esta guía rápida en cualquier vista",
        keys: ["?"],
      },
    ],
  },
  {
    title: "Navegación rápida (G + tecla)",
    items: [
      {
        label: "Ir a Resumen / Órdenes / Agenda",
        desc: "Presioná G seguido de R (Resumen), O (Órdenes) o A (Agenda)",
        keys: ["G", "R / O / A"],
      },
      {
        label: "Ir a Presupuestos / Productos / Servicios",
        desc: "Presioná G seguido de Q, P o S",
        keys: ["G", "Q / P / S"],
      },
      {
        label: "Ir a Clientes / WhatsApp / Reportes / Configuración",
        desc: "Presioná G seguido de C, W, E o ,",
        keys: ["G", "C / W / E / ,"],
      },
    ],
  },
  {
    title: "Buscador rápido y ventanas",
    items: [
      {
        label: "Mover selección",
        desc: "Recorrer resultados arriba o abajo",
        keys: ["↑", "↓"],
      },
      {
        label: "Abrir resultado seleccionado",
        desc: "Ir directamente al elemento resaltado",
        keys: ["↵"],
      },
      {
        label: "Cerrar modal o panel",
        desc: "Salir del buscador rápido o ventana activa",
        keys: ["Esc"],
      },
    ],
  },
] as const;

export function KeyboardShortcutsModal({ isOpen, onClose }: QuickModalProps) {
  const titleId = useId();

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy={titleId}
      className="w-full max-w-135"
    >
      <div className="relative w-full rounded-3xl bg-(--t-raised) text-(--t-text) shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-(--t-line)">
          <div>
            <h2
              id={titleId}
              className="text-[17px] font-semibold text-(--t-text)"
            >
              Atajos de teclado
            </h2>
            <p className="text-[12.5px] text-(--t-muted)">
              Acciones rápidas disponibles en todo el panel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="t-ibtn"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-6 space-y-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="text-[11px] font-bold tracking-[0.07em] uppercase text-(--t-faint) mb-2">
                {group.title}
              </p>
              <div className="divide-y divide-(--t-line)">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-4 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-(--t-text)">
                        {item.label}
                      </p>
                      <p className="text-[12px] text-(--t-muted)">
                        {item.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k) => (
                        <kbd
                          key={`${item.label}-${k}`}
                          className="inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-lg bg-(--t-card-2) text-[12px] font-semibold text-(--t-text) shadow-[inset_0_0_0_1px_var(--t-line-2)]"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-(--t-line) bg-(--t-card-2)">
          <Link href="/dashboard/settings" onClick={onClose} className="t-link">
            Ir a Configuración →
          </Link>
          <button type="button" onClick={onClose} className="t-btn-sm">
            Listo
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}

interface HelpCenterModalProps extends QuickModalProps {
  onOpenFinder: () => void;
  onOpenShortcuts: () => void;
}

const HELP_TOPICS = [
  {
    icon: FiShoppingBag,
    title: "Órdenes y tablero",
    desc: "Procesá pedidos de productos y solicitudes de servicio técnico. Podés confirmar pagos, emitir comprobantes y registrar envíos por WhatsApp.",
    href: "/dashboard/orders",
  },
  {
    icon: FiPackage,
    title: "Catálogo y stock",
    desc: "Ajustá existencias rápidamente desde la tabla o tarjetas, filtrá productos con stock bajo y exportá el inventario completo a CSV.",
    href: "/dashboard/products",
  },
  {
    icon: FiTool,
    title: "Agenda de instalaciones",
    desc: "Visualizá visitas programadas por semana, mes o lista, detectá horarios superpuestos, abrí direcciones en Google Maps y avisá por WhatsApp.",
    href: "/dashboard/schedule",
  },
  {
    icon: FiShield,
    title: "Presupuestos y permisos",
    desc: "Armá presupuestos en PDF/WhatsApp y convertilos en órdenes, o administrá roles y auditoría desde Configuración.",
    href: "/dashboard/quotes",
  },
] as const;

export function HelpCenterModal({
  isOpen,
  onClose,
  onOpenFinder,
  onOpenShortcuts,
}: HelpCenterModalProps) {
  const titleId = useId();

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy={titleId}
      className="w-full max-w-150"
    >
      <div className="relative w-full rounded-3xl bg-(--t-raised) text-(--t-text) shadow-[var(--t-shadow-pop),inset_0_0_0_1px_var(--t-line)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-(--t-line)">
          <div className="flex items-center gap-2.5">
            <span className="rounded-[10px] bg-(--t-primary-soft) text-(--t-primary-ink) flex items-center justify-center size-9">
              <FiBookOpen className="size-4.5" />
            </span>
            <div>
              <h2
                id={titleId}
                className="text-[17px] font-semibold text-(--t-text)"
              >
                Centro de ayuda · Fiber Connect
              </h2>
              <p className="text-[12.5px] text-(--t-muted)">
                Guía del panel administrativo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="t-ibtn"
          >
            <FiX className="size-4" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {HELP_TOPICS.map((topic) => {
            const Icon = topic.icon;
            return (
              <Link
                key={topic.title}
                href={topic.href}
                onClick={onClose}
                className="rounded-2xl bg-(--t-card-2) p-4 space-y-2 transition-colors hover:bg-(--t-well)"
              >
                <span className="rounded-[10px] bg-(--t-card) text-(--t-primary-ink) flex items-center justify-center size-8 shadow-[inset_0_0_0_1px_var(--t-line)]">
                  <Icon className="size-4" />
                </span>
                <p className="text-[14px] font-semibold text-(--t-text)">
                  {topic.title}
                </p>
                <p className="text-[12.5px] text-(--t-muted) leading-relaxed">
                  {topic.desc}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 border-t border-(--t-line) bg-(--t-card-2)">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFinder();
              }}
              className="t-btn-sm"
            >
              <FiCompass className="size-3.5" />
              Buscador rápido (⌘K)
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShortcuts();
              }}
              className="t-btn-sm"
            >
              Atajos (?)
            </button>
          </div>
          <button type="button" onClick={onClose} className="t-btn-primary">
            Entendido
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
