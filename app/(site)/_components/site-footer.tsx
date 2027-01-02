import Link from "next/link";
import { FiExternalLink, FiMail, FiMapPin } from "react-icons/fi";
import {
  BUSINESS_EMAIL,
  BUSINESS_LOCATION,
} from "@/shared/config/business.config";

const COPYRIGHT_YEAR = 2026;

export default function Footer() {
  const contactInfo = [
    { Icon: FiMail, text: BUSINESS_EMAIL, href: `mailto:${BUSINESS_EMAIL}` },
    { Icon: FiMapPin, text: BUSINESS_LOCATION, href: null },
  ];

  return (
    <footer className="footer-bg relative">
      <div className="h-px bg-linear-to-r from-transparent via-blue-500 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
          <div className="space-y-4 sm:space-y-5 lg:space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-(--primary)">
              Fiber Connect
            </h2>
            <p className="text-xs/relaxed sm:text-sm footer-bottom-text max-w-sm">
              Soluciones tecnológicas de alta velocidad e infraestructura de
              fibra óptica para hogares, empresas e industrias en Argentina.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-(--text) mb-3">
              Legal y Privacidad
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link
                  href="/seguimiento"
                  className="footer-contact-text transition-colors"
                >
                  Seguimiento de Pedido
                </Link>
              </li>
              <li>
                <Link
                  href="/terminos"
                  className="footer-contact-text transition-colors"
                >
                  Términos y Condiciones (Garantía 6 Meses)
                </Link>
              </li>
              <li>
                <Link
                  href="/privacidad"
                  className="footer-contact-text transition-colors"
                >
                  Política de Privacidad y Derechos ARCO
                </Link>
              </li>
              <li>
                <a
                  href="https://www.argentina.gob.ar/defensadelconsumidor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-secondary hover:text-(--text) transition-colors"
                >
                  <span>Defensa de las y los Consumidores</span>
                  <FiExternalLink aria-hidden="true" className="size-3" />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-base sm:text-lg font-bold text-(--text) mb-3">
              Contacto
            </h2>
            <ul className="space-y-3">
              {contactInfo.map((info) => (
                <li key={info.text}>
                  <div className="footer-contact-item flex items-center gap-2.5 transition-transform duration-200 hover:translate-x-1">
                    <info.Icon
                      aria-hidden="true"
                      className="footer-contact-icon size-4 sm:size-5 shrink-0 transition-colors duration-200"
                    />
                    {info.href === null ? (
                      <span className="footer-contact-text text-xs sm:text-sm transition-colors duration-200">
                        {info.text}
                      </span>
                    ) : (
                      <a
                        href={info.href}
                        className="footer-contact-text text-xs sm:text-sm transition-colors duration-200"
                      >
                        {info.text}
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 sm:mt-10 pt-4 sm:pt-6 footer-border-top">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
            <p className="text-xs sm:text-sm footer-bottom-text">
              © {COPYRIGHT_YEAR} Fiber Connect Argentina. Todos los derechos
              reservados.
            </p>
            <p className="text-xs sm:text-sm footer-bottom-text">
              {BUSINESS_LOCATION}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
