import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Education");
  return { title: t("certificateTitle"), description: t("certificateIntro") };
}

export default async function ReadingCertificatePage() {
  const t = await getTranslations("Customer.Education");
  const sections = [
    { number: "01", title: "reportNumberTitle", body: "reportNumberBody" },
    { number: "02", title: "proportionsTitle", body: "proportionsBody" },
    { number: "03", title: "clarityPlotTitle", body: "clarityPlotBody" },
  ] as const;
  const measures = [
    ["tableLabel", "tableBody"], ["depthLabel", "depthBody"],
    ["crownLabel", "crownBody"], ["pavilionLabel", "pavilionBody"],
  ] as const;
  const symbols = [["crystalLabel", "crystalBody"], ["featherLabel", "featherBody"], ["pinpointLabel", "pinpointBody"], ["cloudLabel", "cloudBody"]] as const;
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-[var(--color-line)] bg-[var(--color-stone)] py-12 md:py-16">
        <div className="page max-w-4xl space-y-4">
          <Link href="/education" className="inline-flex items-center gap-2 text-xs text-[var(--color-slate)] hover:text-[var(--color-ink)]"><ArrowLeft className="size-3.5" />{t("education")}</Link>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-slate)]">{t("certificateEyebrow")}</p>
          <h1 className="font-serif text-3xl text-[var(--color-ink)] md:text-5xl">{t("certificateTitle")}</h1>
          <p className="max-w-3xl text-sm leading-7 text-[var(--color-slate)] md:text-base">{t("certificateIntro")}</p>
        </div>
      </header>
      <section className="page space-y-6 py-12 md:py-16">
        {sections.map((section) => <article key={section.number} className="border border-[var(--color-line)] bg-white p-6 md:p-8"><div className="flex items-center gap-3 border-b border-[var(--color-line)] pb-4"><span className="bg-[var(--color-stone)] px-2 py-1 font-mono text-xs">{section.number}</span><h2 className="font-serif text-xl">{t(section.title)}</h2></div><p className="mt-5 text-sm leading-7 text-[var(--color-slate)]">{t(section.body)}</p></article>)}
        <div className="grid gap-3 sm:grid-cols-2">
          {measures.map(([title, body]) => <div key={title} className="border border-[var(--color-line)] bg-[var(--color-stone)] p-5"><h3 className="font-semibold text-sm">{t(title)}</h3><p className="mt-2 text-xs leading-6 text-[var(--color-slate)]">{t(body)}</p></div>)}
        </div>
        <div className="border border-[var(--color-line)] p-6 md:p-8"><h2 className="font-serif text-xl">{t("clarityPlotTitle")}</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">{symbols.map(([title, body]) => <div key={title}><h3 className="text-sm font-semibold">{t(title)}</h3><p className="mt-1 text-xs leading-6 text-[var(--color-slate)]">{t(body)}</p></div>)}</div></div>
        <div className="flex flex-col gap-4 rounded-2xl bg-[var(--color-stone)] p-6 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><ShieldCheck className="size-6 shrink-0 text-[var(--color-loupe)]" /><div><h2 className="font-serif text-lg">{t("verificationTitle")}</h2><p className="mt-1 text-sm text-[var(--color-slate)]">{t("verificationBody")}</p></div></div><Link href="/diamonds" className="inline-flex rounded-full bg-[var(--color-ink)] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white">{t("browseCertified")}</Link></div>
      </section>
    </main>
  );
}
