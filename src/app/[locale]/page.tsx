import { HeroCarousel } from "@/components/home/HeroCarousel";
import { EditorialMonographBanner } from "@/components/home/EditorialMonographBanner";
import { EditorialMarqueeRibbon } from "@/components/home/EditorialMarqueeRibbon";
import { FindYourDiamond, Reveal } from "@/components/home/HomeMotion";
import {
  OriginCompare,
  HowItWorks,
  ClientReviews,
  GemologistConciergeBand,
  HomeFAQ,
} from "@/components/home/HomeSections";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import type { Banner } from "@/lib/types/catalog";
import { HomeProductCard as ProductCard } from "@/components/home/HomeProductCard";
import { getNewArrivals } from "@/lib/api/products";
import { ApiError } from "@/lib/api/client";
import { NotAvailableYet } from "@/components/common/NotAvailableYet";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

/**
 * Home page (10 sections): hero · trust ribbon · find your diamond (shape/size/budget) ·
 * natural vs lab-grown · new this month · how it works + 4 Cs · editorial banner ·
 * talk to a gemologist · client reviews · FAQ.
 */
export default async function HomePage() {
  const t = await getTranslations("HomePage");
  const seller = await getTranslations("Seller");
  const naturalHref = "/diamonds/natural";
  const labHref = "/diamonds/lab-grown";

  const banners: Banner[] = [
    {
      id: "b1",
      title: t("title"),
      text: t("description"),
      ctaLabel: t("browseDiamonds"),
      ctaHref: "/diamonds",
      shape: "ROUND",
      startsAt: "",
      endsAt: "",
    },
    {
      id: "b2",
      title: t("labTitle"),
      text: t("labDescription"),
      ctaLabel: t("labCta"),
      ctaHref: labHref,
      shape: "OVAL",
      startsAt: "",
      endsAt: "",
    },
    {
      id: "b3",
      title: t("cutsTitle"),
      text: t("cutsDescription"),
      ctaLabel: t("cutsCta"),
      ctaHref: "/diamonds?shape=emerald",
      shape: "EMERALD",
      startsAt: "",
      endsAt: "",
    },
  ];

  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/hero/loose-stone.webp"
        fetchPriority="high"
      />

      {/* 1. Hero (with an Aceternity-style spotlight glow) */}
      <HeroCarousel banners={banners} />

      {/* 2. Moving trust ribbon (Magic UI marquee) */}
      <EditorialMarqueeRibbon />

      {/* 3. Find your diamond: shape, size or budget, in one tabbed section */}
      <FindYourDiamond />

      {/* 4. Natural or Lab-Grown */}
      <OriginCompare naturalHref={naturalHref} labHref={labHref} />

      {/* 5. New This Month */}
      <section className="home-deferred home-deferred--arrivals w-full border-b border-line bg-white py-16 lg:py-20" id="new-month">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <Reveal className="flex items-end justify-between gap-4">
            <div>
              <span className="section-eyebrow mb-2">{t("arrivalsEyebrow")}</span>
              <h2 id="new" className="font-serif text-[32px] font-normal text-ink sm:text-[38px]">
                {t("arrivalsTitle")}
              </h2>
            </div>
            <Link href="/diamonds?sort=newest" className="btn-link">
              {t("viewAll")}
            </Link>
          </Reveal>
          <Suspense fallback={<div className="skeleton mt-6 h-80" />}>
            <NewArrivals />
          </Suspense>
        </div>
      </section>

      {/* 6. How it works + the 4 Cs */}
      <div className="home-deferred home-deferred--how-it-works">
        <HowItWorks />
      </div>

      {/* 7. Editorial photo banner */}
      <Reveal className="home-deferred home-deferred--editorial">
        <EditorialMonographBanner />
      </Reveal>

      {/* 8. Talk to a gemologist (with a travelling border beam) */}
      <div className="home-deferred home-deferred--concierge">
        <GemologistConciergeBand />
      </div>

      {/* 9. Client reviews */}
      <Reveal className="home-deferred home-deferred--reviews">
        <ClientReviews />
      </Reveal>

      {/* 10. Frequently asked questions */}
      <Reveal className="home-deferred home-deferred--faq">
        <HomeFAQ />
        <section className="border-t border-line bg-stone px-6 py-12 text-center">
          <h2 className="mb-5 font-serif text-4xl">{seller("partner")}</h2>
          <Link className="btn btn-primary" href="/seller/register">{seller("apply")}</Link>
        </section>
      </Reveal>
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("HomePage");
  return {
    title: t("metadataTitle"),
    description: t("metadataDescription"),
  };
}

/** Newest diamonds from the live catalogue (streams in, so the page never waits for the API). */
async function NewArrivals() {
  await connection();
  const t = await getTranslations("HomePage");
  let newest: Awaited<ReturnType<typeof getNewArrivals>>;
  try {
    newest = await getNewArrivals(4);
  } catch (error) {
    if (error instanceof ApiError && error.code === "NOT_AVAILABLE") {
      return (
        <NotAvailableYet
          title={t("arrivalsUnavailableTitle")}
          whatsappLabel={t("whatsappUs")}
          phoneLabel={t("callUs")}
          contactLabel={t("contactUs")}
          className="mt-6"
        >
          {t("arrivalsUnavailableBody")}
        </NotAvailableYet>
      );
    }

    console.warn("Could not load homepage new arrivals.", error);
    return (
      <div role="status" className="mt-6 border border-line bg-stone p-6 text-sm leading-6 text-slate">
        {t("arrivalsLoadError")}{" "}
        <Link href="/diamonds" className="font-medium text-ink underline underline-offset-4">
          {t("browseAllDiamonds")}
        </Link>
        .
      </div>
    );
  }

  if (newest.length === 0) {
    return (
      <p role="status" className="mt-6 text-sm leading-6 text-slate">
        {t("noArrivals")}{" "}
        <Link href="/diamonds" className="font-medium text-ink underline underline-offset-4">
          {t("browseAllDiamonds")}
        </Link>
        .
      </p>
    );
  }

  return (
    <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {newest.map((p, i) => (
        <li key={p.id}>
          <Reveal delay={i * 90} className="h-full">
            <ProductCard product={p} compact />
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
