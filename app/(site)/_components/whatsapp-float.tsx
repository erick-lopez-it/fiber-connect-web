"use client";

import { useEffect, useState } from "react";
import { FiX } from "react-icons/fi";
import {
  WHATSAPP_FLOAT_DELAY,
  WHATSAPP_FLOAT_HIDE_DELAY,
  WHATSAPP_NUMBER,
} from "@/shared/config/app.config";

const createWhatsAppUrl = (phoneNumber: string, message: string) =>
  `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
);

function detectOpenModal(): boolean {
  const modals = document.querySelectorAll('[data-modal="true"], dialog[open]');
  return Array.from(modals).some((modal) => {
    if (modal.tagName === "DIALOG") return (modal as HTMLDialogElement).open;
    return (
      modal.classList.contains("opacity-100") ||
      (modal as HTMLElement).style.display !== "none"
    );
  });
}

export default function WhatsAppFloat() {
  const [isVisible, setIsVisible] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const heroHeight = window.innerHeight;
      setIsVisible(window.scrollY > heroHeight * 0.8);
    };

    const syncModals = () => {
      setIsModalOpen(detectOpenModal());
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    window.addEventListener("fc:modal-change", syncModals);
    document.addEventListener("toggle", syncModals, true);

    handleScroll();
    syncModals();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      window.removeEventListener("fc:modal-change", syncModals);
      document.removeEventListener("toggle", syncModals, true);
    };
  }, []);

  useEffect(() => {
    if (isVisible && !showTooltip && !tooltipDismissed && !isModalOpen) {
      const tooltipTimer = setTimeout(() => {
        setShowTooltip(true);
      }, WHATSAPP_FLOAT_DELAY);

      return () => clearTimeout(tooltipTimer);
    }
  }, [isVisible, showTooltip, tooltipDismissed, isModalOpen]);

  useEffect(() => {
    if (!showTooltip) return;
    const hideTimer = setTimeout(() => {
      setShowTooltip(false);
      setTooltipDismissed(true);
    }, WHATSAPP_FLOAT_HIDE_DELAY);

    return () => clearTimeout(hideTimer);
  }, [showTooltip]);

  const whatsappDigits = WHATSAPP_NUMBER.replace(/\D/g, "");
  const shouldShowTooltip = showTooltip && !isModalOpen;

  const handleWhatsAppClick = () => {
    if (!whatsappDigits) return;
    const message = "Hola! Quiero consultar sobre sus productos y servicios.";
    const whatsappUrl = createWhatsAppUrl(whatsappDigits, message);
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  if (!whatsappDigits || !isVisible || isModalOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      {shouldShowTooltip && (
        <div className="absolute bottom-full right-0 mb-2 sm:mb-3 transition-opacity duration-300">
          <div className="relative px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl shadow-lg min-w-45 sm:min-w-50 border bg-(--background-secondary) border-(--border-color) text-(--text)">
            <button
              type="button"
              onClick={() => {
                setShowTooltip(false);
                setTooltipDismissed(true);
              }}
              className="absolute top-1.5 sm:top-2 right-1.5 sm:right-2 p-1 rounded-md transition-colors text-(--text-secondary) hover:text-(--text) hover:bg-(--hover-bg)"
              aria-label="Cerrar aviso de WhatsApp"
            >
              <FiX className="size-3.5 sm:size-4" />
            </button>

            <p className="text-xs sm:text-sm font-medium pr-6 sm:pr-8 text-(--text)">
              ¿Necesitas ayuda?
            </p>
            <p className="text-xs mt-1 text-(--text-secondary)">
              Escribinos por WhatsApp
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleWhatsAppClick}
        className="group relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-lg hover:shadow-2xl transition-[transform,box-shadow,filter] duration-200 hover:scale-105 animate-pulse-scale bg-(--success) hover:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-(--success)"
        aria-label="Contactar a Fiber Connect por WhatsApp (se abre en una nueva pestaña)"
      >
        <WhatsAppIcon className="size-6 sm:size-8 text-white relative z-10 group-hover:scale-105 transition-transform duration-200" />
      </button>
    </div>
  );
}
