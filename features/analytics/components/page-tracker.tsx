"use client";

import { usePathname } from "next/navigation";
import { usePageTracker } from "@/features/analytics/hooks/use-page-tracker";

export default function PageTracker() {
  const pathname = usePathname();
  usePageTracker(pathname);
  return null;
}
