"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

interface UseIntersectionVisibilityOptions {
  threshold?: number;
  triggerOnce?: boolean;
}

interface UseIntersectionVisibilityReturn<T extends HTMLElement> {
  ref: RefObject<T | null>;
  isVisible: boolean;
}

export function useIntersectionVisibility<
  T extends HTMLElement = HTMLDivElement,
>(
  options: UseIntersectionVisibilityOptions = {},
): UseIntersectionVisibilityReturn<T> {
  const { threshold = 0.1, triggerOnce = true } = options;
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isIntersecting = entry.isIntersecting;

        if (isIntersecting && triggerOnce) {
          setIsVisible(true);
          observer.disconnect();
          return;
        }

        if (!triggerOnce) {
          setIsVisible(isIntersecting);
        }
      },
      { threshold },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold, triggerOnce]);

  return { ref, isVisible };
}
