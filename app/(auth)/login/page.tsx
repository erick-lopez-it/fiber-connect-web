import type { Metadata } from "next";
import LoginForm from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Acceso administrativo",
  robots: { index: false, follow: false, noarchive: true },
};

export default function LoginPage() {
  return <LoginForm />;
}
