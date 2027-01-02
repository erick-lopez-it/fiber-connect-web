import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { isPanelOnlyMode } from "@/shared/config/panel-mode.config";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://fiberconnect.com.ar";
const panelOnly = isPanelOnlyMode();

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export const metadata: Metadata = panelOnly
  ? {
      metadataBase: new URL(siteUrl),
      title: {
        default: "Fiber Connect — Panel administrativo",
        template: "%s | Fiber Connect",
      },
      description: "Panel administrativo de Fiber Connect.",
      robots: {
        index: false,
        follow: false,
        noarchive: true,
        nocache: true,
      },
      openGraph: {
        type: "website",
        locale: "es_AR",
        siteName: "Fiber Connect",
        title: "Fiber Connect — Panel administrativo",
        description: "Panel administrativo de Fiber Connect.",
      },
      twitter: {
        card: "summary_large_image",
        title: "Fiber Connect — Panel administrativo",
        description: "Panel administrativo de Fiber Connect.",
      },
    }
  : {
      metadataBase: new URL(siteUrl),
      title: {
        default: "Fiber Connect",
        template: "%s | Fiber Connect",
      },
      description:
        "Socio tecnológico de alto valor especializado en soluciones de conectividad y fibra óptica",
      alternates: { canonical: "/" },
      openGraph: {
        type: "website",
        locale: "es_AR",
        url: "/",
        siteName: "Fiber Connect",
        title: "Fiber Connect",
        description: "Soluciones de conectividad, seguridad y fibra óptica.",
      },
      twitter: {
        card: "summary_large_image",
        title: "Fiber Connect",
        description: "Soluciones de conectividad, seguridad y fibra óptica.",
      },
    };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Inline anti-FOUC theme bootstrap script using a fixed literal string
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var stored = null;
                try {
                  var raw = window.localStorage.getItem('fc-theme');
                  if (raw === 'light' || raw === 'dark') {
                    stored = raw;
                  }
                } catch (e) {}
                var prefersDark = false;
                try {
                  prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
                } catch (e) {}
                var useDark = stored ? stored === 'dark' : prefersDark;
                var html = document.documentElement;
                html.classList.toggle('dark', useDark);
                html.dataset.theme = useDark ? 'dark' : 'light';
                html.dataset.themePreference = stored || 'system';
                var meta = document.querySelector('meta[name="color-scheme"]');
                if (meta) {
                  meta.content = stored || 'light dark';
                }
              })();
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${inter.variable} antialiased`}
      >
        <a
          href="#main-content"
          tabIndex={0}
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-9999 focus:px-4 focus:py-2 focus:bg-(--primary) focus:text-white focus:rounded-lg focus:shadow-xl focus:outline-none focus:ring-2 focus:ring-white"
        >
          Saltar al contenido principal
        </a>
        {children}
      </body>
    </html>
  );
}
