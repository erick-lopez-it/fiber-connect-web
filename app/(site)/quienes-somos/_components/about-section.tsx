import Image from "next/image";
import Link from "next/link";
import { FiArrowRight, FiCheckCircle } from "react-icons/fi";
import {
  ABOUT_APPROACH,
  ABOUT_METRICS,
  ABOUT_PROCESS_STEPS,
  ABOUT_SECTORS,
  ABOUT_STANDARDS,
} from "./about.data";

export default function AboutSection({
  headingLevel = 2,
}: {
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const SectionHeading = headingLevel === 1 ? "h2" : "h3";
  const CardHeading = headingLevel === 1 ? "h3" : "h4";

  return (
    <div
      id="quienes-somos"
      className="w-full bg-(--background) text-(--text) transition-colors duration-300"
    >
      {/* 1. Hero editorial */}
      <section className="px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 lg:pt-36 pb-14 sm:pb-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2.5 self-start px-3.5 py-1.5 rounded-full bg-(--background-secondary) border border-(--border-color)">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-[#2be4c0] shrink-0"
              />
              <span className="text-[13px] font-medium text-(--text)">
                Cafayate, Salta · Cobertura en el NOA
              </span>
            </div>

            <Heading className="font-poppins text-[clamp(2.35rem,4.6vw,3.75rem)] font-bold tracking-tight leading-[1.06] text-(--text) text-balance">
              Quiénes Somos
            </Heading>

            <p className="text-[16px] sm:text-[17.5px] leading-[1.68] text-(--text-secondary) max-w-[60ch]">
              En Fiber Connect diseñamos, instalamos y respaldamos
              infraestructura de fibra óptica, conectividad Wi-Fi extendida y
              seguridad electrónica para hogares, comercios e industrias en
              Salta y todo el NOA.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/contacto"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#0b2c78] text-white font-medium text-[15px] hover:bg-[#1f6bff] dark:bg-[#2563eb] dark:hover:bg-[#1f6bff] transition-colors"
              >
                <span>Solicitar evaluación</span>
                <FiArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/servicios"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-(--background-secondary) text-(--text) border border-(--border-color) font-medium text-[15px] hover:bg-black/4 dark:hover:bg-white/6 transition-colors"
              >
                <span>Ver servicios</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden bg-[#071538] border border-black/8 dark:border-white/10 shadow-[0_20px_50px_-20px_rgba(7,21,56,0.3)]">
              <div className="relative aspect-4/3 w-full">
                <Image
                  src="/images/services-cta.webp"
                  alt="Técnico de Fiber Connect realizando instalación de conectividad y seguridad electrónica"
                  fill
                  priority
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="p-5 sm:p-6 bg-[#071538] text-white flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold tracking-wide uppercase text-[#2be4c0]">
                    Ingeniería de campo propia
                  </p>
                  <p className="mt-1 text-[13.5px] leading-snug text-white/85">
                    Fusión certificada, medición óptica y puesta en marcha en
                    sitio.
                  </p>
                </div>
                <FiCheckCircle
                  className="size-7 text-[#2be4c0] shrink-0"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Franja de indicadores reales */}
      <section
        aria-label="Indicadores operativos de Fiber Connect"
        className="px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20"
      >
        <div className="max-w-7xl mx-auto rounded-3xl bg-[#071538] text-white border border-white/10 p-7 sm:p-10 shadow-[0_20px_50px_-24px_rgba(7,21,56,0.35)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
            {ABOUT_METRICS.map((metric, idx) => (
              <div
                key={metric.value}
                className={`flex flex-col gap-1.5 ${
                  idx < ABOUT_METRICS.length - 1
                    ? "lg:border-r lg:border-white/12 lg:pr-6"
                    : ""
                }`}
              >
                <span className="font-poppins text-[clamp(2rem,3vw,2.6rem)] font-bold leading-none text-[#2be4c0] tabular-nums">
                  {metric.value}
                </span>
                <p className="text-sm/snug text-white/80">{metric.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Nuestra historia y enfoque técnico */}
      <section className="px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto rounded-3xl bg-(--background-secondary) border border-(--border-color) p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="relative aspect-4/3 w-full rounded-2xl overflow-hidden bg-[#0b1220] border border-(--border-color)">
              <Image
                src="/images/tecnico.webp"
                alt="Equipo técnico de Fiber Connect trabajando en infraestructura de fibra óptica"
                fill
                sizes="(min-width: 1024px) 38vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="space-y-2.5">
              <span className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#1f6bff] dark:text-[#60a5fa]">
                Nuestra historia y enfoque técnico
              </span>
              <SectionHeading className="font-poppins text-[clamp(1.75rem,3vw,2.45rem)] font-bold leading-[1.14] tracking-tight text-(--text) text-balance">
                Nacimos para terminar con las instalaciones improvisadas en la
                región
              </SectionHeading>
            </div>

            <div className="space-y-4 text-[15px] leading-[1.7] text-(--text-secondary) max-w-[65ch]">
              <p>
                En Cafayate y los Valles Calchaquíes era habitual convivir con
                cables expuestos, cortes frecuentes ante cada cambio climático y
                servicios técnicos que desaparecían después de cobrar la
                instalación.
              </p>
              <p>
                Fiber Connect surgió como respuesta técnica concreta a ese
                problema: relevamos cada proyecto en sitio, diseñamos la red
                antes de tender un solo metro de cable, trabajamos con cableado
                prolijo y respondemos de manera directa cuando el cliente nos
                necesita.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5 border-t border-(--border-color)">
              {ABOUT_APPROACH.map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <item.icon
                    className="size-5 text-[#1f6bff] dark:text-[#60a5fa] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-(--text)">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-snug text-(--text-secondary)">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Cómo trabajamos (4 etapas) */}
      <section className="px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <span className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#0b2c78] dark:text-[#2be4c0]">
              Método de trabajo
            </span>
            <SectionHeading className="font-poppins text-[clamp(1.75rem,3vw,2.45rem)] font-bold leading-[1.14] tracking-tight text-(--text)">
              Cómo trabajamos en cada proyecto
            </SectionHeading>
            <p className="text-[15.5px] leading-[1.65] text-(--text-secondary)">
              Un proceso ordenado en cuatro etapas para que sepas qué se
              instala, cómo se ejecuta y qué respaldo tenés después de la
              entrega.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {ABOUT_PROCESS_STEPS.map((step) => (
              <article
                key={step.number}
                className="h-full rounded-2xl bg-(--background-secondary) border border-(--border-color) p-6 flex flex-col gap-4 shadow-[0_6px_24px_-16px_rgba(11,44,120,0.16)] dark:shadow-none"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center justify-center size-9 rounded-full bg-[#dce9ff] text-[#0b2c78] dark:bg-[#121c33] dark:text-[#2be4c0] text-[14px] font-bold tabular-nums">
                    {step.number}
                  </span>
                  <step.icon
                    className="size-5 text-[#1f6bff] dark:text-[#60a5fa]"
                    aria-hidden="true"
                  />
                </div>
                <CardHeading className="font-syne text-lg/snug font-bold text-(--text)">
                  {step.title}
                </CardHeading>
                <p className="text-[14px] leading-[1.62] text-(--text-secondary)">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Estándares y pilares técnicos */}
      <section className="bg-[#071538] text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <span className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#2be4c0]">
              Estándares técnicos
            </span>
            <SectionHeading className="font-poppins text-[clamp(1.75rem,3vw,2.45rem)] font-bold leading-[1.14] tracking-tight text-white">
              Pilares que definen cada instalación
            </SectionHeading>
            <p className="text-[15.5px] leading-[1.65] text-white/75">
              La estabilidad de una red no depende de la suerte: depende del
              criterio constructivo, el hardware elegido y la documentación que
              queda en tus manos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ABOUT_STANDARDS.map((pillar) => (
              <article
                key={pillar.title}
                className="h-full rounded-2xl bg-[#121c33] border border-white/10 p-7 flex flex-col gap-4"
              >
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center justify-center size-12 rounded-xl bg-[#071538] border border-white/10 text-[#2be4c0] shrink-0">
                    <pillar.icon className="size-5.5" aria-hidden="true" />
                  </span>
                  <CardHeading className="font-syne text-[19px] font-bold leading-snug text-white">
                    {pillar.title}
                  </CardHeading>
                </div>
                <p className="text-[14.5px] leading-[1.68] text-white/75">
                  {pillar.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Sectores que conectamos */}
      <section
        id="sectores"
        className="px-4 sm:px-6 lg:px-8 py-16 sm:py-24 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <span className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#0b2c78] dark:text-[#2be4c0]">
              Alcance operativo
            </span>
            <SectionHeading className="font-poppins text-[clamp(1.75rem,3vw,2.45rem)] font-bold leading-[1.14] tracking-tight text-(--text)">
              Sectores que conectamos en Salta y el NOA
            </SectionHeading>
            <p className="text-[15.5px] leading-[1.65] text-(--text-secondary)">
              Adaptamos la ingeniería de red, la cobertura inalámbrica y el
              resguardo electrónico a la operación real de cada entorno.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {ABOUT_SECTORS.map((sector) => (
              <Link
                key={sector.title}
                href="/contacto"
                className={`group rounded-2xl bg-(--background-secondary) border border-(--border-color) overflow-hidden flex flex-col transition-colors hover:border-[#1f6bff] dark:hover:border-[#60a5fa] ${
                  sector.featured ? "md:col-span-3" : "md:col-span-2"
                }`}
              >
                <div className="relative aspect-16/10 w-full overflow-hidden bg-[#0b1220]">
                  <Image
                    src={sector.image}
                    alt={sector.alt}
                    fill
                    sizes={
                      sector.featured
                        ? "(min-width: 768px) 50vw, 100vw"
                        : "(min-width: 768px) 33vw, 100vw"
                    }
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6 flex flex-col gap-2 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <CardHeading className="font-syne text-lg/snug font-bold text-(--text) group-hover:text-[#1f6bff] dark:group-hover:text-[#60a5fa] transition-colors">
                      {sector.title}
                    </CardHeading>
                    <sector.icon
                      className="size-5 text-[#1f6bff] dark:text-[#60a5fa] shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-[14px] leading-[1.6] text-(--text-secondary)">
                    {sector.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CTA final */}
      <section className="px-4 sm:px-6 lg:px-8 pb-20 sm:pb-24">
        <div className="max-w-7xl mx-auto rounded-3xl bg-[#0b2c78] text-white border border-white/10 p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-[0_24px_60px_-24px_rgba(11,44,120,0.4)]">
          <div className="max-w-2xl space-y-3">
            <span className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#2be4c0]">
              Evaluación técnica sin cargo
            </span>
            <SectionHeading className="font-poppins text-[clamp(1.7rem,3vw,2.35rem)] font-bold leading-[1.14] tracking-tight text-white">
              ¿Necesitás proyectar o ordenar tu red en Salta o el NOA?
            </SectionHeading>
            <p className="text-[15.5px] leading-[1.65] text-white/80">
              Coordiná un relevamiento en sitio con nuestro equipo técnico o
              conocé el equipamiento profesional con el que trabajamos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contacto"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#2be4c0] text-[#071538] font-semibold text-[15px] hover:bg-white transition-colors"
            >
              <span>Solicitar evaluación</span>
              <FiArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/productos"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#071538] text-white border border-white/20 font-medium text-[15px] hover:bg-[#121c33] transition-colors"
            >
              <span>Ver productos</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
