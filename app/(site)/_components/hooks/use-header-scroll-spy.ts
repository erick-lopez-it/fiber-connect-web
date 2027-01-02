"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { getLenis } from "../lenis-instance";

export const SCROLL_SECTION_IDS = ["inicio"] as const;
export type SectionId = (typeof SCROLL_SECTION_IDS)[number];

export type HeaderNavItem =
  | {
      type: "scroll";
      id: SectionId;
      href: string;
      label: string;
    }
  | {
      type: "route";
      href: string;
      label: string;
    };

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  { type: "scroll", id: "inicio", href: "/", label: "Inicio" },
  { type: "route", href: "/quienes-somos", label: "Quiénes Somos" },
  { type: "route", href: "/servicios", label: "Servicios" },
  { type: "route", href: "/productos", label: "Productos" },
  { type: "route", href: "/contacto", label: "Contacto" },
] as const;

export function useHeaderScrollSpy(pathname: string, reducedMotion: boolean) {
  const isHome = pathname === "/";
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>("inicio");
  const navItemRefs = useRef<Map<string, HTMLAnchorElement>>(new Map());
  const pillInitializedRef = useRef(false);
  const [activePill, setActivePill] = useState<{
    left: number;
    width: number;
    animate: boolean;
  } | null>(null);

  useEffect(() => {
    if (pathname === "/") setActiveSection("inicio");
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isHome) return;

    const observers: IntersectionObserver[] = [];
    const visibilityMap = new Map<SectionId, number>();

    const pickActive = () => {
      if (window.scrollY < 100) {
        setActiveSection("inicio");
        return;
      }
      let bestId: SectionId = "inicio";
      let bestRatio = 0;
      visibilityMap.forEach((ratio, id) => {
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      });
      if (bestRatio > 0) setActiveSection(bestId);
    };

    SCROLL_SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;

      const obs = new IntersectionObserver(
        ([entry]) => {
          visibilityMap.set(id, entry.intersectionRatio);
          pickActive();
        },
        {
          rootMargin: "-10% 0px -10% 0px",
          threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
        },
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => {
      observers.forEach((o) => {
        o.disconnect();
      });
    };
  }, [isHome]);

  const scrollToSection = useCallback((sectionId: SectionId) => {
    setActiveSection(sectionId);
    const lenis = getLenis();

    if (sectionId === "inicio") {
      if (lenis) lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const target = document.getElementById(sectionId);
    if (target) {
      if (lenis) lenis.scrollTo(target, { offset: -96 });
      else target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const isScrollActive = (id: SectionId) => isHome && activeSection === id;
  const isExternalActive = (href: string) => pathname === href;
  const activeNavHref =
    HEADER_NAV_ITEMS.find((item) =>
      item.type === "scroll"
        ? isHome && activeSection === item.id
        : pathname === item.href,
    )?.href ?? null;

  useLayoutEffect(() => {
    const updatePill = (allowAnimate: boolean) => {
      if (!activeNavHref) {
        setActivePill(null);
        return;
      }
      const el = navItemRefs.current.get(activeNavHref);
      if (!el) return;
      const animate =
        allowAnimate && pillInitializedRef.current && !reducedMotion;
      pillInitializedRef.current = true;
      setActivePill({ left: el.offsetLeft, width: el.offsetWidth, animate });
    };

    updatePill(true);
    const handleResize = () => updatePill(false);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [activeNavHref, reducedMotion]);

  const registerNavItem = useCallback(
    (href: string, el: HTMLAnchorElement | null) => {
      if (el) navItemRefs.current.set(href, el);
      else navItemRefs.current.delete(href);
    },
    [],
  );

  return {
    isHome,
    isScrolled,
    activePill,
    scrollToSection,
    isScrollActive,
    isExternalActive,
    registerNavItem,
  };
}
