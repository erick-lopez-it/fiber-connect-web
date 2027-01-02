import type { ReactNode } from "react";
import { AuthProvider } from "@/features/auth/context/auth-provider";
import { urbanist } from "@/shared/config/fonts.config";
import "./auth.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider attemptRefresh={false}>
      <main
        id="main-content"
        tabIndex={-1}
        className={`${urbanist.variable} fc-auth min-h-screen outline-none`}
      >
        {children}
      </main>
    </AuthProvider>
  );
}
