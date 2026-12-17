import * as React from "react";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { ShieldCheck, Truck, Lock, Clock } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Shipping");
  return {
    title: t("title"),
    description: t("intro"),
  };
}

export default async function ShippingPage() {
  const t = await getTranslations("Customer.Shipping");
  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-[var(--color-line)] bg-[var(--color-stone)] py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-slate)]">
            {t("eyebrow")}
          </p>
          <h1 className="font-serif text-3xl md:text-5xl text-[var(--color-ink)]">
            {t("title")}
          </h1>
          <p className="font-sans text-sm md:text-base text-[var(--color-slate)] max-w-xl mx-auto">
            {t("intro")}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-[var(--color-line)] p-6 bg-white space-y-3">
            <div className="flex items-center gap-2 text-[var(--color-ink)]">
              <Truck className="size-5" />
              <h2 className="font-serif text-lg">{t("courierTitle")}</h2>
            </div>
            <p className="font-sans text-xs text-[var(--color-slate)] leading-relaxed">
              {t("courierBody")}
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-6 bg-white space-y-3">
            <div className="flex items-center gap-2 text-[var(--color-ink)]">
              <Lock className="size-5" />
              <h2 className="font-serif text-lg">{t("sealTitle")}</h2>
            </div>
            <p className="font-sans text-xs text-[var(--color-slate)] leading-relaxed">
              {t("sealBody")}
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-6 bg-white space-y-3">
            <div className="flex items-center gap-2 text-[var(--color-ink)]">
              <ShieldCheck className="size-5 text-emerald-700" />
              <h2 className="font-serif text-lg">{t("signedTitle")}</h2>
            </div>
            <p className="font-sans text-xs text-[var(--color-slate)] leading-relaxed">
              {t("signedBody")}
            </p>
          </div>

          <div className="border border-[var(--color-line)] p-6 bg-white space-y-3">
            <div className="flex items-center gap-2 text-[var(--color-ink)]">
              <Clock className="size-5" />
              <h2 className="font-serif text-lg">{t("timelineTitle")}</h2>
            </div>
            <p className="font-sans text-xs text-[var(--color-slate)] leading-relaxed">
              {t("timelineBody")}
            </p>
          </div>
        </div>

        <section className="border border-[var(--color-line)] bg-white p-6 md:p-8 space-y-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink)]">
            {t("internationalEyebrow")}
          </p>
          <h2 className="font-serif text-2xl text-[var(--color-ink)]">
            {t("internationalTitle")}
          </h2>
          <p className="font-sans text-sm leading-relaxed text-[var(--color-slate)]">
            {t("internationalBody")}
          </p>
          <a
            href="mailto:info@keianluxandor.com?subject=International%20shipping%20enquiry"
            className="inline-flex text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-ink)] underline underline-offset-4"
          >
            {t("internationalLink")}
          </a>
        </section>

        <div className="border border-[var(--color-line)] bg-[var(--color-stone)] p-6 text-center space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-ink)] font-semibold">
            {t("verificationTitle")}
          </p>
          <p className="font-sans text-xs text-[var(--color-slate)] max-w-lg mx-auto">
            {t("verificationBody")}
          </p>
        </div>
      </div>
    </div>
  );
}
