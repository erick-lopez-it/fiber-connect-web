"use client";

import type { ReactNode } from "react";
import { getLenis } from "../lenis-instance";

interface HeroScrollCtaProps {
  targetId: string;
  className?: string;
  children: ReactNode;
}

export default function HeroScrollCta({
  targetId,
  className,
  children,
}: HeroScrollCtaProps) {
  const handleScroll = () => {
    const element = document.getElementById(targetId);
    if (!element) return;

    const lenis = getLenis();

    if (lenis) {
      lenis.scrollTo(element, { offset: -80 });
    } else {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <button type="button" onClick={handleScroll} className={className}>
      {children}
    </button>
  );
}
