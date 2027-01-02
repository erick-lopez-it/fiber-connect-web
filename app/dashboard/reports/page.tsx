import { VisitorAnalyticsSlot } from "@/app/dashboard/reports/_components/visitor-analytics-slot";
import { ReportsView } from "@/features/reports/components/reports-view";

export const instant = false;

export default function ReportsPage() {
  return <ReportsView analyticsSlot={<VisitorAnalyticsSlot />} />;
}
