import FaqAccordion, { type FaqItem } from "./faq-accordion";

const faqs: readonly FaqItem[] = [
  {
    id: 1,
    question: "¿Qué tipo de cámaras de seguridad instalan?",
    answer:
      "Instalamos cámaras IP de alta definición (Full HD y 4K), tanto para interiores como exteriores. Trabajamos con equipos resistentes a la intemperie, con visión nocturna, detección de movimiento y acceso remoto en tiempo real desde cualquier dispositivo.",
  },
  {
    id: 2,
    question: "¿Ofrecen internet satelital en zonas rurales o alejadas?",
    answer:
      "Sí. Somos especialistas en conectividad para zonas rurales y localidades sin fibra óptica. Instalamos soluciones satelitales y de radioenlace que garantizan una conexión estable, ideal para campos, fincas, establecimientos rurales y pequeñas localidades.",
  },
  {
    id: 3,
    question: "¿Cuánto tiempo demora una instalación?",
    answer:
      "La mayoría de las instalaciones residenciales o comerciales se completan en un solo día. Para proyectos más grandes como fábricas, hospitales o complejos de múltiples cámaras, coordinamos un cronograma de trabajo que minimiza la interrupción de tu actividad.",
  },
  {
    id: 4,
    question: "¿Incluye soporte técnico después de la instalación?",
    answer:
      "Sí. Todos nuestros proyectos incluyen soporte técnico post-instalación. Contamos con un tiempo de respuesta menor a 2 horas y técnicos propios (no tercerizados) disponibles para atender cualquier inconveniente.",
  },
  {
    id: 5,
    question: "¿Puedo ver las cámaras desde mi celular?",
    answer:
      "Absolutamente. Configuramos el acceso remoto a tus cámaras a través de aplicaciones móviles para iOS y Android. Podrás monitorear tu propiedad, recibir alertas de movimiento y revisar grabaciones desde cualquier lugar del mundo.",
  },
  {
    id: 6,
    question: "¿En qué zonas de Salta operan?",
    answer:
      "Operamos en toda la provincia de Salta, incluyendo la capital, el interior y localidades rurales. También atendemos proyectos en provincias vecinas del norte argentino. Contáctanos para confirmar cobertura en tu área.",
  },
];

export default function FAQ() {
  return (
    <section
      id="preguntas-frecuentes"
      className="scroll-mt-20 w-full py-20 sm:py-28 lg:py-32 bg-(--background) transition-colors duration-300"
    >
      <div className="max-w-350 mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-start">
          <div className="faq-title-area lg:col-span-4 lg:sticky lg:top-32">
            <h2 className="font-sans text-[clamp(1.8rem,3vw,2.5rem)] font-medium leading-[1.1] tracking-tight text-(--text) mb-6">
              Preguntas
              <br />
              Frecuentes
            </h2>
            <p className="text-[15px] text-(--text-secondary) leading-relaxed font-light">
              Respondemos las dudas más comunes sobre nuestros servicios de
              seguridad y conectividad.
            </p>
          </div>

          <div className="faq-accordion-area lg:col-span-8">
            <FaqAccordion items={faqs} />
          </div>
        </div>
      </div>
    </section>
  );
}
