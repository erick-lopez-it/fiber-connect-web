"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiPause, FiPlay } from "react-icons/fi";
import { useReducedMotion } from "@/shared/hooks/use-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

const projects = [
  {
    id: "01",
    type: "Planta industrial",
    location: "General Güemes",
    province: "Salta",
    image: "/images/projects/planta-industrial.webp",
    thumb: "/images/projects/planta-industrial.webp",
  },
  {
    id: "02",
    type: "Torre corporativa",
    location: "Nueva Córdoba",
    province: "Córdoba",
    image: "/images/projects/torre-corporativa.webp",
    thumb: "/images/projects/torre-corporativa.webp",
  },
  {
    id: "03",
    type: "Centro comercial",
    location: "Palermo",
    province: "Buenos Aires",
    image: "/images/projects/centro-comercial.webp",
    thumb: "/images/projects/centro-comercial.webp",
  },
  {
    id: "04",
    type: "Hospital regional",
    location: "Ciudad de Mendoza",
    province: "Mendoza",
    image: "/images/projects/hospital-regional.webp",
    thumb: "/images/projects/hospital-regional.webp",
  },
  {
    id: "05",
    type: "Institución educativa",
    location: "San Miguel de Tucumán",
    province: "Tucumán",
    image: "/images/projects/institucion-educativa.webp",
    thumb: "/images/projects/institucion-educativa.webp",
  },
  {
    id: "06",
    type: "Hotel boutique",
    location: "San Carlos de Bariloche",
    province: "Río Negro",
    image: "/images/projects/hotel-boutique.webp",
    thumb: "/images/projects/hotel-boutique.webp",
  },
  {
    id: "07",
    type: "Centro logístico",
    location: "Puerto Norte",
    province: "Rosario",
    image: "/images/projects/centro-logistico.webp",
    thumb: "/images/projects/centro-logistico.webp",
  },
  {
    id: "08",
    type: "Establecimiento rural",
    location: "San Carlos",
    province: "Salta",
    image: "/images/projects/establecimiento-rural.webp",
    thumb: "/images/projects/establecimiento-rural.webp",
  },
  {
    id: "09",
    type: "Edificio residencial",
    location: "Recoleta",
    province: "Buenos Aires",
    image: "/images/projects/edificio-residencial.webp",
    thumb: "/images/projects/edificio-residencial.webp",
  },
];

const TOTAL_PROJECTS = projects.length;

export default function ProjectsGallery() {
  const [current, setCurrent] = useState(0);
  const reducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const touchStartX = useRef(0);
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isInView, setIsInView] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);

  const goTo = (next: number) => {
    setCurrent((next + TOTAL_PROJECTS) % TOTAL_PROJECTS);
  };

  useEffect(() => {
    const handleVisibility = () => setIsDocumentVisible(!document.hidden);
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    if (
      reducedMotion ||
      isPaused ||
      hasFocus ||
      isHovered ||
      !isInView ||
      !isDocumentVisible
    )
      return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % TOTAL_PROJECTS);
    }, 5000);
    return () => clearInterval(timer);
  }, [
    isHovered,
    isInView,
    isDocumentVisible,
    reducedMotion,
    isPaused,
    hasFocus,
  ]);

  useGSAP(
    () => {
      if (reducedMotion) {
        gsap.set([containerRef.current, ".gallery-title", ".gallery-sub"], {
          opacity: 1,
          clearProps: "transform",
        });
        ScrollTrigger.create({
          trigger: containerRef.current,
          start: "top 85%",
          once: true,
          onEnter: () => setIsInView(true),
        });
        return;
      }
      gsap.from(containerRef.current, {
        opacity: 0,
        y: 40,
        duration: 1.0,
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 85%",
          onEnter: () => setIsInView(true),
          toggleActions: "play none none none",
        },
        ease: "power3.out",
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ".gallery-texts-wrap",
          start: "top 85%",
          toggleActions: "play none none none",
        },
      });

      tl.from(".gallery-title", {
        opacity: 0,
        y: 20,
        duration: 0.8,
        ease: "power3.out",
      });

      tl.from(
        ".gallery-sub",
        {
          opacity: 0,
          y: 20,
          duration: 0.8,
          ease: "power3.out",
        },
        "-=0.6",
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diffX) > 50) {
      goTo(current + (diffX > 0 ? 1 : -1));
    }
  };

  return (
    <section
      ref={sectionRef}
      className="w-full bg-(--background) py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 flex justify-center transition-colors duration-400"
    >
      <div
        ref={containerRef}
        className="w-full max-w-350 mx-auto bg-slate-50 dark:bg-[#141414] bg-clip-padding ring-1 ring-black/6 dark:ring-white/10 rounded-4xl md:rounded-[3rem] p-6 md:p-10 lg:p-16 flex flex-col items-center transition-colors duration-300"
      >
        <div className="gallery-texts-wrap text-center max-w-5xl mx-auto mb-5 md:mb-14 flex flex-col items-center">
          <h2 className="gallery-title font-sans text-[clamp(1.8rem,3vw,2.5rem)] font-medium text-(--text) mb-5 leading-[1.1] tracking-tight">
            Algunos de nuestros
            <br />
            trabajos realizados.
          </h2>
          <p className="gallery-sub text-[15px] md:text-lg text-(--text-secondary) font-light leading-relaxed mb-0 max-w-2xl">
            Instalaciones reales en comercios, hogares e industrias de la
            región.
          </p>
        </div>

        <section
          className="gallery-frame w-full relative overflow-clip"
          aria-roledescription="carrusel"
          aria-label="Proyectos realizados"
          onFocusCapture={() => setHasFocus(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setHasFocus(false);
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="gallery-stage absolute inset-0"
            aria-live={reducedMotion || isPaused || hasFocus ? "polite" : "off"}
          >
            {projects.map((proj, idx) => {
              const isActive = idx === current && isInView;
              return (
                <div
                  key={proj.id}
                  aria-hidden={!isActive}
                  className={`gallery-slide ${isActive ? "gallery-slide--active z-10" : "gallery-slide--hidden z-0"}`}
                >
                  <div className="gallery-bg" style={{ position: "absolute" }}>
                    {isActive && (
                      <Image
                        src={proj.image}
                        alt=""
                        fill
                        sizes="(max-width: 1400px) 100vw, 1400px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="gallery-vignette" />
                  <div className="gallery-content">
                    <div className="gallery-meta">
                      <span className="gallery-type">{proj.type}</span>
                    </div>
                    <p className="gallery-loc">
                      {proj.location}{" "}
                      <span className="gallery-prov">, {proj.province}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="gallery-ui absolute inset-0 z-20 pointer-events-none flex flex-col justify-between">
            <div
              className="gallery-label-wrap flex justify-center w-full"
              aria-hidden="true"
            />

            <div className="gallery-bottom pointer-events-auto flex items-end justify-between px-6 md:px-12 pb-8 w-full">
              <div className="gallery-thumbs hidden md:flex gap-2">
                {projects.map((proj, idx) => (
                  <button
                    type="button"
                    key={`thumb-${proj.id}`}
                    style={{ position: "relative" }}
                    onClick={() => goTo(idx)}
                    aria-current={idx === current ? "true" : undefined}
                    className={`gallery-thumb relative overflow-clip ${idx === current ? "gallery-thumb--active" : ""}`}
                    aria-label={`Ver proyecto ${proj.location}`}
                  >
                    <Image
                      src={proj.thumb}
                      alt=""
                      fill
                      sizes="80px"
                      loading="lazy"
                      fetchPriority="low"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={reducedMotion}
                aria-pressed={isPaused || reducedMotion}
                aria-label={
                  reducedMotion
                    ? "Reproducción automática pausada por movimiento reducido"
                    : isPaused
                      ? "Reanudar reproducción de proyectos"
                      : "Pausar reproducción de proyectos"
                }
                onClick={() => setIsPaused((value) => !value)}
                className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg bg-black/80 px-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-100 disabled:cursor-default"
              >
                {isPaused && !reducedMotion ? (
                  <FiPlay aria-hidden="true" />
                ) : (
                  <FiPause aria-hidden="true" />
                )}
                {reducedMotion ? "En pausa" : isPaused ? "Reanudar" : "Pausar"}
              </button>
            </div>

            <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-4 md:px-8 pointer-events-none z-30">
              <button
                type="button"
                onClick={() => goTo(current - 1)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    goTo(current - 1);
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    goTo(current + 1);
                  }
                }}
                className="gallery-arrow pointer-events-auto"
                aria-label="Proyecto anterior"
              >
                <FiChevronLeft
                  className="size-6 md:size-12"
                  strokeWidth={1.5}
                />
              </button>
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    goTo(current - 1);
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    goTo(current + 1);
                  }
                }}
                className="gallery-arrow pointer-events-auto"
                aria-label="Proyecto siguiente"
              >
                <FiChevronRight
                  className="size-6 md:size-12"
                  strokeWidth={1.5}
                />
              </button>
            </div>

            <div className="gallery-progress">
              <div
                className="gallery-progress-fill"
                style={{ width: `${((current + 1) / TOTAL_PROJECTS) * 100}%` }}
              />
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
