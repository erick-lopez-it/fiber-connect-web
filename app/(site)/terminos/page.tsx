import type { Metadata } from "next";
import Link from "next/link";
import { FiCheckSquare, FiFileText, FiShield } from "react-icons/fi";
import { BUSINESS_EMAIL } from "@/shared/config/business.config";

export const metadata: Metadata = {
  title: "Términos y Condiciones",
  description:
    "Términos y condiciones de uso, contratación y garantía legal conforme a la Ley 24.240 de Defensa del Consumidor.",
  alternates: { canonical: "/terminos" },
  openGraph: {
    title: "Términos y Condiciones | Fiber Connect",
    description:
      "Términos y condiciones de uso, contratación y garantía legal conforme a la Ley 24.240 de Defensa del Consumidor.",
    url: "/terminos",
    type: "website",
  },
};

export default function TerminosPage() {
  return (
    <article className="min-h-screen pt-24 pb-12 sm:pt-28 sm:pb-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10 text-(--text-secondary)">
      <header className="space-y-4 border-b border-slate-700/60 pb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
          <FiFileText className="size-3.5" />
          <span>Marco Regulatorio — Ley 24.240</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-(--text) tracking-tight">
          Términos y Condiciones de Contratación
        </h1>
        <p className="text-xs sm:text-sm text-(--text-secondary)">
          Última actualización: 16 de octubre de 2026. Válido para la República
          Argentina.
        </p>
      </header>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Identificación del Prestador
        </h2>
        <p>
          El presente sitio web y la plataforma de comercialización electrónica
          son operados por{" "}
          <strong className="text-(--text)">Fiber Connect</strong>, proveedor de
          soluciones integrales de conectividad, redes de fibra óptica,
          infraestructura y equipamiento tecnológico en la República Argentina.
          Para cualquier notificación legal o consulta comercial, el canal
          habilitado es{" "}
          <a
            href={`mailto:${BUSINESS_EMAIL}`}
            className="text-blue-700 dark:text-blue-400 underline underline-offset-2"
          >
            {BUSINESS_EMAIL}
          </a>
          .
        </p>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Comercialización de Productos Físicos
        </h2>
        <p>
          Todos los precios exhibidos en el catálogo de productos están
          expresados en{" "}
          <strong className="text-(--text)">Pesos Argentinos (ARS)</strong> e
          incluyen el Impuesto al Valor Agregado (IVA). Las órdenes de compra se
          procesan mediante confirmación atómica de inventario y registro de
          orden con facturación oficial conforme a las normas de la
          Administración Federal de Ingresos Públicos (AFIP).
        </p>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Régimen de Solicitud de Servicios y Cotizaciones
        </h2>
        <p>
          Los servicios de tendido de fibra, enlaces corporativos y
          mantenimiento técnico no constituyen contratos de adhesión de precio
          cerrado inmediato en el catálogo web. Al enviar una solicitud de
          servicio, el usuario solicita una{" "}
          <strong className="text-(--text)">cotización técnica a medida</strong>
          , la cual será evaluada por nuestro departamento de ingeniería según
          la factibilidad geográfica y técnica de la instalación.
        </p>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Garantía Legal Obligatoria (Art. 11 Ley 24.240)
        </h2>
        <div className="p-5 rounded-2xl bg-(--background-secondary) border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 font-semibold text-sm">
            <FiShield className="size-5 shrink-0" />
            <span>Garantía Legal de 6 Meses</span>
          </div>
          <p className="text-xs/relaxed sm:text-sm text-(--text-secondary)">
            Todos los productos nuevos comercializados por Fiber Connect gozan
            de una garantía legal obligatoria de{" "}
            <strong className="text-(--text)">6 (seis) meses corridos</strong> a
            partir de su entrega efectiva, cubriendo defectos de fabricación o
            vicios que impidan su uso regular. Ante fallas de origen, el
            consumidor podrá solicitar reparación, sustitución o restitución
            dineraria en los términos de la Ley 24.240.
          </p>
        </div>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Derecho de Revocación (Art. 34 Ley 24.240)
        </h2>
        <p>
          En compras realizadas a distancia o por medios electrónicos, el
          consumidor tiene el derecho irrenunciable a revocar la aceptación
          dentro del plazo de{" "}
          <strong className="text-(--text)">10 (diez) días corridos</strong>{" "}
          contados desde la entrega del bien o celebración del contrato. Los
          gastos de devolución corren por cuenta de Fiber Connect.
        </p>
        <div className="pt-2">
          <Link
            href="/contacto"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-800 dark:text-blue-300 border border-blue-500/30 text-xs sm:text-sm font-semibold transition-colors"
          >
            <FiCheckSquare className="size-4" />
            <span>Contactar para gestionar una revocación</span>
          </Link>
        </div>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Jurisdicción y Resolución de Conflictos
        </h2>
        <p>
          Para cualquier controversia derivada del uso de la plataforma o de las
          relaciones de consumo celebradas a través de la misma, rigen las leyes
          de la República Argentina. Serán competentes los tribunales ordinarios
          del domicilio del consumidor, sin perjuicio de las instancias
          administrativas previas de conciliación (COPREC / Dirección de Defensa
          del Consumidor).
        </p>
      </section>
    </article>
  );
}
