import * as React from "react";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Privacy");
  return {
    title: t("title"),
    description: t("metaDescription"),
  };
}

export default async function PrivacyPage() {
  const t = await getTranslations("Customer.Privacy");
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
            {t("effectiveDate")}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16 font-sans text-xs text-[var(--color-slate)] space-y-8 leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("controllerTitle")}</h2>
          <p>{t("controllerBody")}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("panTitle")}</h2>
          <p>{t("panBody")}</p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("disclosureTitle")}</h2>
          <p>
            {t("disclosureIntro")}
          </p>
          <ul className="list-disc pl-5 space-y-1 font-mono text-[11px]">
            <li>{t("courierDisclosure")}</li>
            <li>{t("paymentDisclosure")}</li>
            <li>{t("labDisclosure")}</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("rightsTitle")}</h2>
          <p>{t("rightsBody")}</p>
        </section>
      </div>
    </div>
  );
}
