import type { MouseEvent } from "react";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return true;
  }
  return Boolean(document.querySelector('[data-motion="reduced"]'));
}

export function triggerThemeTransition(
  event: MouseEvent<HTMLElement>,
  toggleTheme: () => void,
) {
  if (
    typeof document === "undefined" ||
    prefersReducedMotion() ||
    !("startViewTransition" in document)
  ) {
    toggleTheme();
    return;
  }

  const trigger =
    event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  const rect = trigger?.getBoundingClientRect();
  const x = rect
    ? rect.left + rect.width / 2
    : event.clientX || window.innerWidth - 40;
  const y = rect ? rect.top + rect.height / 2 : event.clientY || 40;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const docWithVT = document as Document & {
    startViewTransition: (cb: () => void) => { ready: Promise<void> };
  };

  const transition = docWithVT.startViewTransition(() => {
    toggleTheme();
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 1200,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {});
}
