import * as React from "react";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Terms");
  return {
    title: t("title"),
    description: t("metaDescription"),
  };
}

export default async function TermsPage() {
  const t = await getTranslations("Customer.Terms");
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-[var(--color-line)] bg-[var(--color-stone)] py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-slate)]">
            {t("eyebrow")}
          </p>
          <h1 className="font-serif text-3xl md:text-5xl text-[var(--color-ink)]">
            {t("title")}
          </h1>
          <p className="font-sans text-xs font-mono uppercase tracking-wider text-[var(--color-muted)]">
            {t("lastUpdated")}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 md:py-8">
        <div className="border border-[var(--color-line)] bg-[var(--color-stone)] p-5 text-sm leading-relaxed text-[var(--color-slate)]">
          <strong className="text-[var(--color-ink)]">{t("internationalTitle")}:</strong> {t("internationalBody")}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16 font-sans text-xs text-[var(--color-slate)] space-y-8 leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("scopeTitle")}</h2>
          <p>{t("scopeBody")}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("certTitle")}</h2>
          <p>{t("certBody")}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("priceTitle")}</h2>
          <p>{t("priceBody")}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("riskTitle")}</h2>
          <p>{t("riskBody")}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("lawTitle")}</h2>
          <p>{t("lawBody")}</p>
        </section>
      </div>
    </div>
  );
}
