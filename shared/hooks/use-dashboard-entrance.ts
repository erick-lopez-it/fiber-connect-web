"use client";

import gsap from "gsap";
import { type RefObject, useLayoutEffect } from "react";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

export function useDashboardEntrance(
  containerRef: RefObject<HTMLElement | null>,
  deps: readonly unknown[] = [],
) {
  const depsSignature = deps.map((d) => String(d)).join("|");

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;

    el.dataset.animKey = depsSignature;
    const cleanups: Array<() => void> = [];

    const ctx = gsap.context(() => {
      const tiles = el.querySelectorAll("[data-tile], [data-kpi]");
      if (tiles.length > 0) {
        gsap.fromTo(
          tiles,
          { y: 6 },
          {
            y: 0,
            duration: 0.28,
            stagger: 0.025,
            ease: "power2.out",
            clearProps: "transform",
          },
        );
      }

      const pops = el.querySelectorAll("[data-pop]");
      if (pops.length > 0) {
        gsap.fromTo(
          pops,
          { scale: 0.985, y: 6 },
          {
            scale: 1,
            y: 0,
            duration: 0.28,
            ease: "power2.out",
            clearProps: "transform",
          },
        );
      }

      const cards = el.querySelectorAll("[data-card]");
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { y: 8 },
          {
            y: 0,
            duration: 0.3,
            stagger: 0.025,
            ease: "power2.out",
            clearProps: "transform",
          },
        );
      }

      const rows = el.querySelectorAll("[data-row]");
      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { y: 6 },
          {
            y: 0,
            duration: 0.24,
            stagger: 0.015,
            ease: "power2.out",
            clearProps: "transform",
          },
        );
      }

      const liftEls = el.querySelectorAll<HTMLElement>("[data-lift]");
      for (const node of liftEls) {
        const onEnter = () => {
          gsap.to(node, {
            y: -4,
            duration: 0.28,
            ease: "power3.out",
          });
        };
        const onLeave = () => {
          gsap.to(node, {
            y: 0,
            duration: 0.28,
            ease: "power3.out",
          });
        };
        node.addEventListener("pointerenter", onEnter);
        node.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          node.removeEventListener("pointerenter", onEnter);
          node.removeEventListener("pointerleave", onLeave);
        });
      }
    }, el);

    return () => {
      for (const fn of cleanups) fn();
      ctx.revert();
    };
  }, [containerRef, depsSignature]);
}
