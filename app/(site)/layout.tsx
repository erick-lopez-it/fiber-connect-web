import { Poppins, Syne } from "next/font/google";
import type { ReactNode } from "react";
import Footer from "@/app/(site)/_components/site-footer";
import Header from "@/app/(site)/_components/site-header";
import SmoothScrollLoader from "@/app/(site)/_components/smooth-scroll-loader";
import WhatsAppFloat from "@/app/(site)/_components/whatsapp-float";
import PageTracker from "@/features/analytics/components/page-tracker";
import { CartProvider } from "@/features/cart/context/cart-provider";
import "./site.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
});

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${poppins.variable} ${syne.variable}`}>
      <CartProvider>
        <SmoothScrollLoader />
        <PageTracker />
        <Header />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <WhatsAppFloat />
      </CartProvider>
    </div>
  );
}
