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
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1F3A32",
};

const baseMetadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    type: "website",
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

const OPEN_GRAPH_LOCALES: Record<string, string> = {
  en: "en_US",
  es: "es_ES",
  fr: "fr_FR",
  de: "de_DE",
  ar: "ar_SA",
  "zh-CN": "zh_CN",
  ja: "ja_JP",
  "pt-BR": "pt_BR",
  it: "it_IT",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    ...baseMetadata,
    openGraph: {
      ...baseMetadata.openGraph,
      locale: OPEN_GRAPH_LOCALES[locale] ?? OPEN_GRAPH_LOCALES.en,
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations("Navigation");

  return (
    <html lang={locale} dir="ltr" className="overflow-x-clip">
      <body className="min-h-screen min-h-[100dvh] overflow-x-clip flex flex-col bg-paper text-ink font-sans antialiased selection:bg-loupe/15 selection:text-ink">
        <NextIntlClientProvider messages={messages}>
        <MarketProvider>
        <GoogleTagManager />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:text-white focus:px-4 focus:py-2 focus:text-xs focus:uppercase focus:tracking-widest"
        >
          {t("skipToContent")}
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
        </NextIntlClientProvider>
      </body>
    </html>
  );
}