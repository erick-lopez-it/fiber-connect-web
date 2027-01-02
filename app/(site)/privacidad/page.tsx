import type { Metadata } from "next";
import { FiExternalLink, FiShield, FiUserCheck } from "react-icons/fi";
import { BUSINESS_EMAIL } from "@/shared/config/business.config";

export const metadata: Metadata = {
  title: "Política de Privacidad y Protección de Datos",
  description:
    "Política de protección de datos personales y ejercicio de derechos ARCO conforme a la Ley 25.326 y disposiciones de la AAIP.",
  alternates: { canonical: "/privacidad" },
  openGraph: {
    title: "Política de Privacidad | Fiber Connect",
    description:
      "Política de protección de datos personales y ejercicio de derechos ARCO conforme a la Ley 25.326 y disposiciones de la AAIP.",
    url: "/privacidad",
    type: "website",
  },
};

export default function PrivacidadPage() {
  return (
    <article className="min-h-screen pt-24 pb-12 sm:pt-28 sm:pb-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10 text-(--text-secondary)">
      <header className="space-y-4 border-b border-slate-700/60 pb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
          <FiShield aria-hidden="true" className="size-3.5" />
          <span>Protección de Datos Personales — Ley 25.326</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-(--text) tracking-tight">
          Política de Privacidad y Tratamiento de Datos
        </h1>
        <p className="text-xs sm:text-sm text-(--text-secondary)">
          Última actualización: 16 de octubre de 2026. Conforme a las directivas
          de la Agencia de Acceso a la Información Pública (AAIP).
        </p>
      </header>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Responsable del Tratamiento
        </h2>
        <p>
          <strong className="text-(--text)">Fiber Connect</strong> es la entidad
          responsable del tratamiento de las bases de datos generadas a través
          de este sitio web. Nos comprometemos a garantizar la confidencialidad,
          integridad y disponibilidad de los datos personales de nuestros
          usuarios en cumplimiento con la Ley Nacional N° 25.326.
        </p>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Finalidad de la Recolección
        </h2>
        <ul className="space-y-2 list-disc list-inside text-(--text-secondary)">
          <li>
            Gestión y despacho de pedidos de productos de fibra óptica y
            conectividad.
          </li>
          <li>
            Contacto comercial y elaboración de cotizaciones personalizadas de
            servicios.
          </li>
          <li>
            Prevención de fraudes, trazabilidad transaccional y cumplimiento de
            obligaciones fiscales.
          </li>
          <li>
            Analítica propia agregada y anónima (sin almacenamiento de dirección
            IP ni trackers de terceros) para optimización del rendimiento,
            respetando la preferencia Do Not Track del navegador.
          </li>
        </ul>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Ejercicio de Derechos ARCO (Acceso, Rectificación, Supresión)
        </h2>
        <p>
          El titular de los datos personales tiene la facultad de ejercer el
          derecho de acceso a los mismos en forma gratuita a intervalos no
          inferiores a seis meses, salvo que se acredite un interés legítimo al
          efecto, así como a solicitar su rectificación, actualización o
          supresión (Art. 14 y 16 Ley 25.326).
        </p>
        <div className="p-5 rounded-2xl bg-(--background-secondary) border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-semibold text-sm">
            <FiUserCheck aria-hidden="true" className="size-5 shrink-0" />
            <span>Procedimiento para Ejercer tus Derechos</span>
          </div>
          <p className="text-xs/relaxed sm:text-sm text-(--text-secondary)">
            Para solicitar acceso, actualización o supresión definitiva de tus
            datos personales, puedes enviar un correo electrónico a{" "}
            <strong className="text-(--text)">{BUSINESS_EMAIL}</strong> con el
            asunto &quot;Derechos ARCO — Ley 25.326&quot;, acompañado de una
            copia de tu Documento Nacional de Identidad (DNI) para acreditar
            titularidad conforme a las buenas prácticas de la AAIP.
          </p>
        </div>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Órgano de Control — Leyenda Oficial AAIP
        </h2>
        <div className="p-5 rounded-2xl bg-(--background-secondary) border border-blue-500/30 text-xs/relaxed sm:text-sm text-(--text-secondary) space-y-3">
          <p className="font-semibold text-(--text)">
            &quot;La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter
            de Órgano de Control de la Ley N° 25.326, tiene la atribución de
            atender las denuncias y reclamos que interpongan quienes resulten
            afectados en sus derechos por incumplimiento de las normas vigentes
            en materia de protección de datos personales.&quot;
          </p>
          <a
            href="https://www.argentina.gob.ar/aaip/datospersonales"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium hover:underline"
          >
            <span>Sitio Oficial de la AAIP</span>
            <FiExternalLink aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </section>

      <section className="space-y-4 text-sm/relaxed sm:text-base">
        <h2 className="text-xl font-bold text-(--text)">
          Política de Cookies y Analítica
        </h2>
        <p>
          Este sitio utiliza exclusivamente cookies técnicas de sesión
          estrictamente necesarias para su funcionamiento (como el carrito y la
          sesión administrativa). No utilizamos cookies publicitarias ni
          trackers de terceros. Para conocer el uso del sitio empleamos
          analítica propia agregada sin almacenamiento de direcciones IP ni
          identificación personal, respetando siempre la configuración Do Not
          Track (DNT) del navegador.
        </p>
      </section>
    </article>
  );
}
