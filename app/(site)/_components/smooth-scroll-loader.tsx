"use client";

import dynamic from "next/dynamic";

const SmoothScrollProvider = dynamic(
  () => import("@/app/(site)/_components/smooth-scroll-provider"),
  { ssr: false },
);

export default function SmoothScrollLoader() {
  return <SmoothScrollProvider />;
}
