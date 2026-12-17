import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const SHAPES = ["Round", "Oval", "Emerald", "Cushion", "Radiant", "Pear", "Princess", "Marquise", "Asscher", "Heart"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Education");
  return { title: t("shapesTitle"), description: t("shapesIntro") };
}

export default async function DiamondShapesPage() {
  const t = await getTranslations("Customer.Education");
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-[var(--color-line)] bg-[var(--color-stone)] py-14 md:py-20"><div className="page max-w-4xl space-y-4"><p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-slate)]">{t("shapesEyebrow")}</p><h1 className="font-serif text-3xl text-[var(--color-ink)] md:text-5xl">{t("shapesTitle")}</h1><p className="max-w-3xl text-sm leading-7 text-[var(--color-slate)] md:text-base">{t("shapesIntro")}</p></div></header>
      <section className="page grid gap-4 py-12 sm:grid-cols-2 lg:grid-cols-3 md:py-16">
        {SHAPES.map((shape) => {
          const key = shape.toLowerCase();
          return <article key={shape} className="flex flex-col border border-[var(--color-line)] p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)]">{t("shapeStyle")}: {t(`${key === "round" || key === "oval" || key === "pear" || key === "princess" || key === "marquise" || key === "heart" ? "brilliantStyle" : key === "emerald" || key === "asscher" ? "stepStyle" : "mixedStyle"}`)}</p>
            <h2 className="mt-3 font-serif text-2xl">{t(`shape${shape}Title`)}</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--color-slate)]">{t(`shape${shape}Desc`)}</p>
            <div className="mt-5 border-t border-[var(--color-line)] pt-4"><p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">{t("shapeSparkle")}</p><p className="mt-1 text-sm">{t(`shape${shape}Sparkle`)}</p><p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">{t("shapeTip")}</p><p className="mt-1 text-xs leading-6 text-[var(--color-slate)]">{t(`shape${shape}Tip`)}</p></div>
            <Link href={`/diamonds?shape=${shape.toUpperCase()}`} className="mt-auto inline-flex pt-6 text-xs font-semibold underline">{t("shapeBrowse")}</Link>
          </article>;
        })}
      </section>
    </main>
  );
}
