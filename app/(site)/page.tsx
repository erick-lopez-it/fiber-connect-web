import FAQ from "@/app/(site)/_components/home/faq";
import Hero from "@/app/(site)/_components/home/hero";
import Problems from "@/app/(site)/_components/home/problems";
import ProjectsGallery from "@/app/(site)/_components/home/projects-gallery";
import Spaces from "@/app/(site)/_components/home/spaces";
import { ServicesShowcase } from "@/features/services/components/services-showcase";
import {
  generateFaqJsonLd,
  generateOrganizationJsonLd,
} from "@/shared/utils/seo-jsonld";
import { serializeJsonLd } from "@/shared/utils/serialize-json-ld";
import "./_components/home/home.css";

export default function HomePage() {
  const orgJsonLd = generateOrganizationJsonLd();
  const faqJsonLd = generateFaqJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD serialized with serializeJsonLd escaping HTML breakouts
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(orgJsonLd) }}
      />
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD serialized with serializeJsonLd escaping HTML breakouts
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <Hero />
      <Problems />
      <ServicesShowcase />
      <Spaces />
      <ProjectsGallery />
      <FAQ />
    </>
  );
}
