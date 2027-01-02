"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiArrowRight, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useReducedMotion } from "@/shared/hooks/use-reduced-motion";

gsap.registerPlugin(ScrollTrigger);

const spaces = [
  {
    id: 1,
    title: "Comercios",
    subtitle: "Locales comerciales y tiendas de todos los rubros.",
    image: "/images/services-cta.webp",
  },
  {
    id: 2,
    title: "Fábricas",
    subtitle: "Plantas industriales y complejos manufactureros.",
    image: "/images/hero-profesional.webp",
  },
  {
    id: 3,
    title: "Escuelas",
    subtitle: "Colegios, institutos y centros educativos.",
    image: "/images/hombre-preocupado.webp",
  },
  {
    id: 4,
    title: "Empresas y Oficinas",
    subtitle: "Torres corporativas, coworkings y oficinas.",
    image: "/images/services-cta.webp",
  },
  {
    id: 5,
    title: "Hogares",
    subtitle: "Casas, departamentos y barrios residenciales.",
    image: "/images/hero-profesional.webp",
  },
  {
    id: 6,
    title: "Clínicas y Hospitales",
    subtitle: "Centros de salud, sanatorios y consultorios.",
    image: "/images/projects/hospital-regional.webp",
  },
  {
    id: 7,
    title: "Hoteles y Resorts",
    subtitle: "Establecimientos hoteleros y turísticos.",
    image: "/images/projects/hotel-boutique.webp",
  },
  {
    id: 8,
    title: "Depósitos y Logística",
    subtitle: "Centros de distribución y hubs logísticos.",
    image: "/images/projects/centro-logistico.webp",
  },
];

export default function Spaces() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const [maxIdx, setMaxIdx] = useState(0);

  const CARD_WIDTH = 290;
  const GAP = 14;

  const calcMaxIdx = useCallback(() => {
    if (!viewportRef.current) return 0;
    const viewportWidth = viewportRef.current.offsetWidth;
    const visibleCards = Math.floor(viewportWidth / (CARD_WIDTH + GAP));
    return Math.max(0, spaces.length - visibleCards);
  }, []);

  useEffect(() => {
    const update = () => setMaxIdx(calcMaxIdx());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [calcMaxIdx]);

  useGSAP(
    () => {
      if (reducedMotion) {
        gsap.set(".spaces-title, .spaces-card", { opacity: 1, y: 0 });
        return;
      }
      gsap.from(".spaces-title", {
        opacity: 0,
        y: 40,
        duration: 1.0,
        scrollTrigger: {
          trigger: ".spaces-title",
          start: "top 85%",
          toggleActions: "play none none none",
        },
        ease: "power3.out",
      });

      gsap.from(".spaces-card", {
        opacity: 0,
        y: 50,
        stagger: 0.05,
        duration: 0.85,
        scrollTrigger: {
          trigger: ".spaces-cards-track",
          start: "top 80%",
          toggleActions: "play none none none",
        },
        ease: "power3.out",
      });
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  const goTo = useCallback(
    (n: number) => {
      const clamped = Math.max(0, Math.min(n, maxIdx));
      setIdx(clamped);
    },
    [maxIdx],
  );

  const barWidth = maxIdx === 0 ? 100 : 20 + (idx / maxIdx) * 80;

  const idxRef = useRef(idx);
  useEffect(() => {
    idxRef.current = idx;
  }, [idx]);
  const dragState = useRef({ dragging: false, startX: 0, startIdx: 0 });
  const touchStart = useRef({ x: 0, idx: 0 });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleMouseDown = (e: MouseEvent) => {
      dragState.current = {
        dragging: true,
        startX: e.clientX,
        startIdx: idxRef.current,
      };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragState.current.dragging) return;
      const diff = dragState.current.startX - e.clientX;
      if (Math.abs(diff) > (CARD_WIDTH + GAP) * 0.28) {
        goTo(dragState.current.startIdx + (diff > 0 ? 1 : -1));
        dragState.current.dragging = false;
      }
    };

    const handleMouseUp = () => {
      dragState.current.dragging = false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (!e.touches[0]) return;
      touchStart.current = { x: e.touches[0].clientX, idx: idxRef.current };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!e.changedTouches[0]) return;
      const diff = touchStart.current.x - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        goTo(touchStart.current.idx + (diff > 0 ? 1 : -1));
      }
    };

    viewport.addEventListener("mousedown", handleMouseDown);
    viewport.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    viewport.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      viewport.removeEventListener("mousedown", handleMouseDown);
      viewport.removeEventListener("touchstart", handleTouchStart);
      viewport.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [goTo]);

  return (
    <section
      id="espacios"
      ref={sectionRef}
      className="scroll-mt-20 w-full py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 transition-colors duration-300 bg-(--background)"
    >
      <div className="max-w-350 mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <h2 className="spaces-title font-sans text-[clamp(1.8rem,3vw,2.5rem)] font-medium leading-[1.1] tracking-tight transition-colors duration-300 text-(--text)">
            Protección moderna
            <br />
            para cualquier espacio
          </h2>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => goTo(idx - 1)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  goTo(idx - 1);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  goTo(idx + 1);
                }
              }}
              aria-label="Anterior"
              className="size-11 rounded-full border border-transparent bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 flex items-center justify-center transition-[transform,background-color] duration-300 hover:scale-105 hover:bg-gray-800 dark:hover:bg-white shadow-md"
            >
              <FiChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(idx + 1)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  goTo(idx - 1);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  goTo(idx + 1);
                }
              }}
              aria-label="Siguiente"
              className="size-11 rounded-full border border-transparent bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 flex items-center justify-center transition-[transform,background-color] duration-300 hover:scale-105 hover:bg-gray-800 dark:hover:bg-white shadow-md"
            >
              <FiChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>

        <section
          ref={viewportRef}
          aria-roledescription="carrusel"
          aria-label="Espacios que protegemos"
          className="overflow-hidden cursor-grab active:cursor-grabbing select-none py-3 rounded-2xl"
        >
          <div
            ref={trackRef}
            className="spaces-cards-track flex gap-3.5"
            style={{
              transform: `translateX(-${idx * (CARD_WIDTH + GAP)}px)`,
              transition: reducedMotion
                ? "none"
                : "transform 0.5s cubic-bezier(0.25,0.46,0.45,0.94)",
            }}
          >
            {spaces.map((space) => (
              <div
                key={space.id}
                style={{ position: "relative" }}
                className="spaces-card group shrink-0 w-72.5 h-97.5 overflow-clip relative"
              >
                <Image
                  src={space.image}
                  alt=""
                  fill
                  sizes="290px"
                  loading="lazy"
                  className="spaces-card__photo object-cover"
                />

                <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/75 to-black/20" />

                <div className="spaces-card__info">
                  <h3 className="spaces-card__title">{space.title}</h3>
                  <p className="spaces-card__subtitle">{space.subtitle}</p>
                </div>

                <Link href="/contacto" className="spaces-card__cta">
                  Más información
                  <FiArrowRight aria-hidden="true" className="size-3" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-8">
          <div className="h-0.5 rounded-xs overflow-hidden transition-colors duration-300 bg-zinc-300 dark:bg-zinc-800">
            <div
              className="h-full rounded-xs transition-[width] duration-400 ease-out bg-(--text)"
              style={{
                width: `${barWidth}%`,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
