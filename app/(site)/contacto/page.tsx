import type { Metadata } from "next";
import { ContactForm } from "@/features/contact/components/contact-form";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Contacta al equipo de Fiber Connect para evaluar tu proyecto.",
  alternates: { canonical: "/contacto" },
  openGraph: {
    title: "Contacto | Fiber Connect",
    description:
      "Contacta al equipo de Fiber Connect para evaluar tu proyecto.",
    url: "/contacto",
    type: "website",
  },
};

export default function ContactPage() {
  return <ContactForm headingLevel={1} />;
}
