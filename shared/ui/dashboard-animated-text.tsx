"use client";

import gsap from "gsap";
import { useEffect, useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "@/shared/utils/theme-transition";

interface SplitHeadlineProps {
  text: string;
  className?: string;
  as?: "h1" | "h2";
}

export function SplitHeadline({
  text,
  className = "",
  as = "h1",
}: SplitHeadlineProps) {
  const rootRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || prefersReducedMotion()) return;

    el.dataset.text = text;
    const tween = gsap.fromTo(
      el,
      { y: 4 },
      {
        y: 0,
        duration: 0.28,
        ease: "power2.out",
        clearProps: "transform",
      },
    );

    return () => {
      tween.kill();
    };
  }, [text]);

  const Tag = as;

  return (
    <Tag ref={rootRef} className={className}>
      {text}
    </Tag>
  );
}

interface AnimatedCounterProps {
  value: number;
  formatter?: (val: number) => string;
  className?: string;
}

const defaultCounterFormatter = (v: number) =>
  Math.round(v).toLocaleString("es-AR");

export function AnimatedCounter({
  value,
  formatter = defaultCounterFormatter,
  className = "",
}: AnimatedCounterProps) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const proxyRef = useRef({ val: 0 });
  const formatterRef = useRef(formatter);
  formatterRef.current = formatter;

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      proxyRef.current.val = value;
      el.textContent = formatterRef.current(value);
      return;
    }

    const tween = gsap.to(proxyRef.current, {
      val: value,
      duration: 0.85,
      ease: "expo.out",
      onUpdate: () => {
        el.textContent = formatterRef.current(proxyRef.current.val);
      },
      onComplete: () => {
        proxyRef.current.val = value;
        el.textContent = formatterRef.current(value);
      },
    });

    return () => {
      tween.kill();
    };
  }, [value]);

  return (
    <span ref={spanRef} className={className}>
      {formatter(value)}
    </span>
  );
}
