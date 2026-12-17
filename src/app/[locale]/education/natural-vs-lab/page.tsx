import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowLeft } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Education");
  return { title: t("naturalLabTitle"), description: t("naturalLabIntro") };
}

export default async function NaturalVsLabPage() {
  const t = await getTranslations("Customer.Education");
  const rows = [
    ["composition", "compositionValue", "compositionValue"],
    ["hardness", "hardnessValue", "hardnessValue"],
    ["refractive", "refractiveValue", "refractiveValue"],
    ["formation", "naturalFormation", "labFormation"],
    ["time", "naturalTime", "labTime"],
    ["grading", "naturalGrading", "labGrading"],
    ["inscription", "naturalInscription", "labInscription"],
  ] as const;
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-[var(--color-line)] bg-[var(--color-stone)] py-12 md:py-16">
        <div className="page max-w-4xl space-y-4">
          <Link href="/education" className="inline-flex items-center gap-2 text-xs text-[var(--color-slate)] hover:text-[var(--color-ink)]"><ArrowLeft className="size-3.5" />{t("education")}</Link>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-slate)]">{t("naturalLabEyebrow")}</p>
          <h1 className="font-serif text-3xl text-[var(--color-ink)] md:text-5xl">{t("naturalLabTitle")}</h1>
          <p className="max-w-3xl text-sm leading-7 text-[var(--color-slate)] md:text-base">{t("naturalLabIntro")}</p>
        </div>
      </header>
      <section className="page space-y-12 py-12 md:py-16">
        <div className="overflow-x-auto border border-[var(--color-line)]">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="bg-[var(--color-stone)] text-[11px] uppercase tracking-wider"><tr><th className="p-4">{t("characteristic")}</th><th className="p-4">{t("natural")}</th><th className="p-4">{t("labGrown")}</th></tr></thead>
            <tbody className="divide-y divide-[var(--color-line)]">{rows.map(([label, natural, lab]) => <tr key={label}><th scope="row" className="p-4 font-semibold">{t(label)}</th><td className="p-4 leading-6 text-[var(--color-slate)]">{t(natural)}</td><td className="p-4 leading-6 text-[var(--color-slate)]">{t(lab)}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <article className="border border-[var(--color-line)] p-6 md:p-8"><h2 className="font-serif text-2xl">{t("naturalSectionTitle")}</h2><p className="mt-3 text-sm leading-7 text-[var(--color-slate)]">{t("naturalSectionBody")}</p><Link className="mt-5 inline-flex text-xs font-semibold underline" href="/diamonds/natural">{t("browseNatural")}</Link></article>
          <article className="border border-[var(--color-line)] p-6 md:p-8"><h2 className="font-serif text-2xl">{t("labSectionTitle")}</h2><p className="mt-3 text-sm leading-7 text-[var(--color-slate)]">{t("labSectionBody")}</p><Link className="mt-5 inline-flex text-xs font-semibold underline" href="/diamonds/lab-grown">{t("browseLab")}</Link></article>
        </div>
        <div className="rounded-2xl bg-[var(--color-stone)] p-6 md:p-8"><h2 className="font-serif text-2xl">{t("chooseTitle")}</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--color-slate)]">{t("chooseBody")}</p></div>
      </section>
    </main>
  );
}
