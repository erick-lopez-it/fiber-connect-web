import type { Metadata } from "next";
import type { ReactNode } from "react";
import DashboardShell from "@/app/dashboard/_components/shell";
import { AuthProvider } from "@/features/auth/context/auth-provider";
import { urbanist } from "@/shared/config/fonts.config";
import { ToastProvider } from "@/shared/ui/toast-provider";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "Panel administrativo",
  robots: { index: false, follow: false, noarchive: true },
};

export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider attemptRefresh>
      <ToastProvider>
        <div className={`${urbanist.variable} fc-dashboard min-h-screen`}>
          <DashboardShell>{children}</DashboardShell>
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}
