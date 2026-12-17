import * as React from "react";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { RotateCcw,   CheckCircle } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Returns");
  return {
    title: t("title"),
    description: t("intro"),
  };
}

export default async function ReturnsPage() {
  const t = await getTranslations("Customer.Returns");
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
        {/* Conditions */}
        <div className="border border-[var(--color-line)] bg-white p-6 md:p-8 space-y-6">
          <h2 className="font-serif text-2xl text-[var(--color-ink)]">{t("requirementsTitle")}</h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="size-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[var(--color-ink)]">
                  {t("sealTitle")}
                </h3>
                <p className="font-sans text-xs text-[var(--color-slate)] mt-0.5 leading-relaxed">
                  {t("sealBody")}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle className="size-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[var(--color-ink)]">
                  {t("dossierTitle")}
                </h3>
                <p className="font-sans text-xs text-[var(--color-slate)] mt-0.5 leading-relaxed">
                  {t("dossierBody")}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle className="size-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[var(--color-ink)]">
                  {t("inspectionTitle")}
                </h3>
                <p className="font-sans text-xs text-[var(--color-slate)] mt-0.5 leading-relaxed">
                  {t("inspectionBody")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Return process */}
        <div className="border border-[var(--color-line)] bg-[var(--color-stone)] p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <RotateCcw className="size-4 text-[var(--color-ink)]" />
            <h3 className="font-serif text-lg text-[var(--color-ink)]">{t("processTitle")}</h3>
          </div>
          <p className="font-sans text-xs text-[var(--color-slate)] leading-relaxed">{t("processBody")}</p>
        </div>

        <section className="border border-[var(--color-line)] bg-white p-6 md:p-8 space-y-3">
          <h2 className="font-serif text-xl text-[var(--color-ink)]">{t("internationalTitle")}</h2>
          <p className="font-sans text-xs text-[var(--color-slate)] leading-relaxed">{t("internationalBody")}</p>
        </section>
      </div>
    </div>
  );
}
