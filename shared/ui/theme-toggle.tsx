"use client";

import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import { useTheme } from "@/shared/hooks/use-theme";
import {
  prefersReducedMotion,
  triggerThemeTransition,
} from "@/shared/utils/theme-transition";

interface ThemeToggleProps {
  id?: string;
  className?: string;
}

const ICON_DURATION = 0.9;
const ICON_EASE = "expo.inOut";

export default function ThemeToggle({ id, className }: ThemeToggleProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hasSettledRef = useRef(false);
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";

  useLayoutEffect(() => {
    if (!mounted) return;
    const button = buttonRef.current;
    if (!button) return;

    const [sun, moon] = button.querySelectorAll<SVGSVGElement>("svg");
    if (!sun || !moon) return;

    const sunState = {
      rotation: isDark ? 90 : 0,
      yPercent: isDark ? 120 : 0,
      opacity: isDark ? 0 : 1,
    };
    const moonState = {
      rotation: isDark ? 0 : -60,
      yPercent: isDark ? 0 : -120,
      opacity: isDark ? 1 : 0,
    };

    const shouldAnimate = hasSettledRef.current && !prefersReducedMotion();
    hasSettledRef.current = true;

    gsap.killTweensOf([sun, moon]);

    if (!shouldAnimate) {
      gsap.set(sun, sunState);
      gsap.set(moon, moonState);
      return;
    }

    gsap.to(sun, {
      ...sunState,
      duration: ICON_DURATION,
      ease: ICON_EASE,
      overwrite: "auto",
    });
    gsap.to(moon, {
      ...moonState,
      duration: ICON_DURATION,
      ease: ICON_EASE,
      overwrite: "auto",
    });

    return () => {
      gsap.killTweensOf([sun, moon]);
    };
  }, [isDark, mounted]);

  const label = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";

  return (
    <button
      ref={buttonRef}
      id={id}
      type="button"
      className={`theme-toggle${className ? ` ${className}` : ""}`}
      onClick={(event) => triggerThemeTransition(event, toggleTheme)}
      disabled={!mounted}
      aria-label={label}
      title={label}
    >
      <svg
        className="theme-toggle__icon theme-toggle__icon--sun"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
      <svg
        className="theme-toggle__icon theme-toggle__icon--moon"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
      </svg>
    </button>
  );
}
