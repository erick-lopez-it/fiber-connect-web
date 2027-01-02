"use client";

import dynamic from "next/dynamic";
import { DashboardSectionSkeleton } from "@/shared/ui/dashboard-skeletons";

const VisitorAnalytics = dynamic(
  () =>
    import("@/features/analytics/components/visitor-analytics").then(
      (m) => m.VisitorAnalytics,
    ),
  { ssr: false, loading: () => <DashboardSectionSkeleton /> },
);

export function VisitorAnalyticsSlot() {
  return <VisitorAnalytics />;
}
