"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, Eye, Gem, Palette, Scale, Sparkles } from "lucide-react";

type FourC = "cut" | "colour" | "clarity" | "carat";
const TABS = [
  { id: "cut", label: "cutTab", subtitle: "cutTabSub", icon: Sparkles },
  { id: "colour", label: "colourTab", subtitle: "colourTabSub", icon: Palette },
  { id: "clarity", label: "clarityTab", subtitle: "clarityTabSub", icon: Eye },
  { id: "carat", label: "caratTab", subtitle: "caratTabSub", icon: Scale },
] as const;

export default function EducationHubPage() {
  const t = useTranslations("Customer.Education");
  const [active, setActive] = useState<FourC>("cut");
  const content = {
    cut: { eyebrow: "cutEyebrow", title: "cutTitle", body: "cutBody", tip: "cutTip", extras: [["brillianceTitle", "brillianceBody"], ["fireTitle", "fireBody"], ["scintillationTitle", "scintillationBody"]] },
    colour: { eyebrow: "colourEyebrow", title: "colourTitle", body: "colourBody", tip: null, extras: [["colourless", "colourlessBody"], ["nearColourless", "nearColourlessBody"], ["faintTint", "faintTintBody"], ["lowerGrades", "lowerGradesBody"]] },
    clarity: { eyebrow: "clarityEyebrow", title: "clarityTitle", body: "clarityBody", tip: "clarityTip", extras: [] },
    carat: { eyebrow: "caratEyebrow", title: "caratTitle", body: "caratBody", tip: "caratTip", extras: [] },
  } as const;
  const selected = content[active];

  return (
    <main className="min-h-screen bg-white">
      <section className="border-b border-[var(--color-line)] bg-[var(--color-stone)] py-16 md:py-24">
        <div className="page max-w-4xl space-y-5 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-slate)]">{t("academyEyebrow")}</p>
          <h1 className="font-serif text-4xl text-[var(--color-ink)] md:text-6xl">{t("hubTitle")}</h1>
          <p className="mx-auto max-w-2xl text-sm leading-7 text-[var(--color-slate)] md:text-base">{t("hubIntro")}</p>
        </div>
      </section>

      <section className="page py-12 md:py-16">
        <div role="tablist" aria-label={t("fourCsTitle")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TABS.map(({ id, label, subtitle, icon: Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={active === id} onClick={() => setActive(id)} className={`flex min-h-24 flex-col items-start justify-center gap-2 rounded-xl border p-4 text-left transition ${active === id ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-white" : "border-[var(--color-line)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-stone)]"}`}>
              <Icon className="size-5" aria-hidden="true" />
              <span className="font-serif text-lg">{t(label)}</span>
              <span className={`text-[11px] ${active === id ? "text-white/70" : "text-[var(--color-muted)]"}`}>{t(subtitle)}</span>
            </button>
          ))}
        </div>

        <article role="tabpanel" className="mt-7 rounded-2xl border border-[var(--color-line)] bg-white p-6 sm:p-9">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-loupe)]">{t(selected.eyebrow)}</p>
          <h2 className="mt-3 font-serif text-3xl font-medium text-[var(--color-ink)]">{t(selected.title)}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--color-slate)]">{t(selected.body)}</p>
          {selected.extras.length > 0 && <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selected.extras.map(([title, body]) => (
              <div key={title} className="border border-[var(--color-line)] bg-[var(--color-stone)] p-5">
                <h3 className="font-serif text-lg font-medium text-[var(--color-ink)]">{t(title)}</h3>
                <p className="mt-2 text-xs leading-6 text-[var(--color-slate)]">{t(body)}</p>
              </div>
            ))}
          </div>}
          {selected.tip && <div className="mt-7 border-l-2 border-[var(--color-loupe)] bg-[var(--color-stone)] p-5"><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--color-loupe)]">{t("atelierTip")}</p><p className="mt-2 text-sm leading-7 text-[var(--color-slate)]">{t(selected.tip)}</p></div>}
        </article>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[var(--color-line)] p-6 sm:col-span-2 lg:col-span-3">
            <h2 className="font-serif text-2xl text-[var(--color-ink)]">{t("budgetTitle")}</h2>
            <ol className="mt-4 grid gap-3 text-sm text-[var(--color-slate)] sm:grid-cols-2">
              {["budget1", "budget2", "budget3", "budget4"].map((key, index) => <li key={key} className="flex gap-3"><span className="font-mono text-xs text-[var(--color-loupe)]">0{index + 1}</span>{t(key)}</li>)}
            </ol>
          </div>
          <Link href="/education/shapes" className="border border-[var(--color-line)] p-5 transition hover:bg-[var(--color-stone)]"><Gem className="size-5 text-[var(--color-loupe)]" /><h3 className="mt-3 font-serif text-lg">{t("shapesTitle")}</h3><span className="mt-3 inline-flex items-center gap-2 text-xs">{t("education")} <ArrowRight className="size-3" /></span></Link>
          <Link href="/education/natural-vs-lab" className="border border-[var(--color-line)] p-5 transition hover:bg-[var(--color-stone)]"><h3 className="font-serif text-lg">{t("naturalLabLink")}</h3><span className="mt-3 inline-flex items-center gap-2 text-xs">{t("education")} <ArrowRight className="size-3" /></span></Link>
          <Link href="/education/reading-a-certificate" className="border border-[var(--color-line)] p-5 transition hover:bg-[var(--color-stone)]"><h3 className="font-serif text-lg">{t("certificateLink")}</h3><span className="mt-3 inline-flex items-center gap-2 text-xs">{t("education")} <ArrowRight className="size-3" /></span></Link>
        </div>
      </section>
    </main>
  );
}
