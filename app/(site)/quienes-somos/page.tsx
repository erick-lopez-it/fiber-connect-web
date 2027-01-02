import type { Metadata } from "next";
import AboutSection from "./_components/about-section";

export const metadata: Metadata = {
  title: "Quiénes somos",
  description:
    "Conocé cómo Fiber Connect diseña, instala y respalda redes de fibra óptica, conectividad Wi-Fi y seguridad electrónica en Cafayate, Salta y el NOA.",
  alternates: { canonical: "/quienes-somos" },
  openGraph: {
    title: "Quiénes somos | Fiber Connect",
    description:
      "Conocé cómo Fiber Connect diseña, instala y respalda redes de fibra óptica, conectividad Wi-Fi y seguridad electrónica en Cafayate, Salta y el NOA.",
    url: "/quienes-somos",
    type: "website",
  },
};

export default function AboutPage() {
  return <AboutSection headingLevel={1} />;
}
