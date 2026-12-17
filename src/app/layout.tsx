import type { Metadata, Viewport } from "next";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { appUrl } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "Just Friends", template: "%s | Just Friends" },
  description: "Graphic tees and hoodies from Durban, South Africa.",
};

export const viewport: Viewport = { themeColor: "#f2f2f2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <body>
        <div aria-hidden className="grain" />
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-paper">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1 pt-28 md:pt-40">
          {children}
        </main>
        <Footer />
        <CartDrawer />
      </body>
    </html>
  );
}
