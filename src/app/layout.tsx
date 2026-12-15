import type { Metadata, Viewport } from "next";
import "@fontsource-variable/jost";
import "./globals.css";
import { site } from "@/lib/site";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MiniCartDrawer } from "@/components/layout/MiniCartDrawer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { ShopSync } from "@/components/layout/ShopSync";
import { Toaster } from "@/components/ui/Toaster";
import { MarketProvider } from "@/components/market/MarketProvider";
import { GoogleTagManager } from "@/components/analytics/GoogleTagManager";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1F3A32",
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: site.url,
    images: [
      {
        url: "/Keian_Luxandor_logo2.png",
        width: 1200,
        height: 630,
        alt: `${site.name} logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: ["/Keian_Luxandor_logo2.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overflow-x-clip">
      <body className="min-h-screen min-h-[100dvh] overflow-x-clip flex flex-col bg-paper text-ink font-sans antialiased selection:bg-loupe/15 selection:text-ink">
        <MarketProvider>
        <GoogleTagManager />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:text-white focus:px-4 focus:py-2 focus:text-xs focus:uppercase focus:tracking-widest"
        >
          Skip to content
        </a>
        <ShopSync />
        <Header />
        <main id="main" className="flex-1 w-full max-w-full">
          {children}
        </main>
        <Footer />
        <MiniCartDrawer />
        <WhatsAppButton />
        <CookieNotice />
        <Toaster />
        </MarketProvider>
      </body>
    </html>
  );
}