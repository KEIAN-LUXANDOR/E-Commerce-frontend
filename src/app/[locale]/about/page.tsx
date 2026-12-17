import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  ArrowUpRight,
  Award,
  Eye,
  Gem,
  ShieldCheck,
  Truck,
} from "lucide-react";

const TENETS = [
  { icon: Award, title: "tenet1Title", body: "tenet1Body" },
  { icon: Eye, title: "tenet2Title", body: "tenet2Body" },
  { icon: Gem, title: "tenet3Title", body: "tenet3Body" },
  { icon: ShieldCheck, title: "tenet4Title", body: "tenet4Body" },
] as const;

const STEPS = [
  { number: "01", title: "step1Title", subtitle: "step1Subtitle", body: "step1Body" },
  { number: "02", title: "step2Title", subtitle: "step2Subtitle", body: "step2Body" },
  { number: "03", title: "step3Title", subtitle: "step3Subtitle", body: "step3Body" },
] as const;

const FAQS = [
  ["faq1Q", "faq1A"],
  ["faq2Q", "faq2A"],
  ["faq3Q", "faq3A"],
  ["faq4Q", "faq4A"],
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.About");
  return { title: t("title"), description: t("intro") };
}

export default async function AboutPage() {
  const t = await getTranslations("Customer.About");

  return (
    <main className="w-full overflow-hidden bg-white text-[var(--color-ink)]">
      <section className="border-b border-[var(--color-line)] bg-white">
        <div className="page grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:gap-12 lg:py-24">
          <div>
            <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-[11px] font-medium tracking-wide text-[var(--color-muted)]">
              <Link href="/" className="hover:text-[var(--color-ink)]">{t("home")}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="text-[var(--color-ink)]">{t("eyebrow")}</span>
            </nav>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-loupe)]">{t("eyebrow")}</p>
            <h1 className="mt-5 max-w-2xl font-serif text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.7rem]">
              {t("title")}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[var(--color-slate)] sm:text-lg sm:leading-8">{t("intro")}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/diamonds" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[var(--color-loupe)]">
                {t("ctaBrowse")} <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className="inline-flex h-12 items-center justify-center rounded-full border border-[var(--color-line-dark)] bg-white px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-ink)] transition hover:bg-[var(--color-stone)]">
                {t("ctaContact")}
              </Link>
            </div>
          </div>
          <div className="relative mx-auto grid aspect-square w-full max-w-[460px] place-items-center overflow-hidden rounded-[46%_54%_48%_52%/43%_46%_54%_57%] border border-white/20 bg-[radial-gradient(ellipse_at_48%_42%,var(--color-loupe),var(--color-ink)_69%)] shadow-[0_24px_70px_rgba(19,36,58,.16)]">
            <div className="absolute inset-[8%] rounded-full border border-white/15" />
            <div className="absolute inset-[18%] rounded-full border border-white/10" />
            <div className="absolute inset-[28%] rounded-full border border-white/10" />
            <svg viewBox="0 0 420 360" className="relative z-10 w-[88%]" fill="none" aria-hidden="true">
              <polygon points="210,24 302,53 366,119 390,190 356,266 284,320 210,345 136,320 64,266 30,190 54,119 118,53" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.65)" strokeWidth="1.5" />
              <polygon points="210,78 302,112 354,190 284,270 210,310 136,270 66,190 118,112" fill="rgba(190,211,235,.12)" stroke="rgba(190,211,235,.8)" />
              <path d="M210 24V78M118 53L118 112L66 190M302 53L302 112L354 190M30 190H390M64 266L136 270L210 310L284 270L356 266M210 78V310M118 112L284 270M302 112L136 270" stroke="rgba(255,255,255,.64)" strokeWidth="1.1" />
              <circle cx="210" cy="190" r="5" fill="rgba(255,255,255,.9)" />
            </svg>
            <div className="absolute bottom-7 rounded-full border border-white/20 bg-[var(--color-ink)]/70 px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/80 backdrop-blur">Keian Luxandor · Atelier</div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--color-stone)] py-16 sm:py-20">
        <div className="page">
          <div className="mb-10 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-loupe)]">{t("standards")}</p>
            <h2 className="mt-4 font-serif text-3xl font-medium tracking-tight sm:text-4xl">{t("experience")}</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--color-slate)]">{t("intro")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {TENETS.map(({ icon: Icon, title, body }, index) => (
              <article key={title} className="rounded-tl-3xl rounded-br-3xl border border-[var(--color-line)] bg-white p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-stone)] text-[var(--color-loupe)]"><Icon className="size-5" aria-hidden="true" /></span>
                  <span className="font-mono text-xs text-[var(--color-muted)]">0{index + 1}</span>
                </div>
                <h3 className="mt-7 font-serif text-xl font-medium">{t(title)}</h3>
                <p className="mt-3 text-sm leading-7 text-[var(--color-slate)]">{t(body)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--color-line)] bg-white py-16 sm:py-20">
        <div className="page grid gap-10 lg:grid-cols-[.75fr_1.25fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-loupe)]">{t("process")}</p>
            <h2 className="mt-4 font-serif text-3xl font-medium tracking-tight sm:text-4xl">{t("title")}</h2>
            <div className="mt-6 flex items-center gap-2 text-xs text-[var(--color-slate)]"><ShieldCheck className="size-4 text-[var(--color-loupe)]" /> {t("standards")}</div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[var(--color-slate)]"><Truck className="size-4 text-[var(--color-loupe)]" /> {t("process")}</div>
          </div>
          <ol className="space-y-4">
            {STEPS.map((step) => (
              <li key={step.number} className="grid gap-4 border-b border-[var(--color-line)] pb-6 sm:grid-cols-[64px_1fr]">
                <span className="font-mono text-sm text-[var(--color-loupe)]">{step.number}</span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--color-muted)]">{t(step.subtitle)}</p>
                  <h3 className="mt-2 font-serif text-xl font-medium">{t(step.title)}</h3>
                  <p className="mt-2 text-sm leading-7 text-[var(--color-slate)]">{t(step.body)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-[var(--color-stone)] py-16 sm:py-20">
        <div className="page max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-loupe)]">{t("faq")}</p>
          <div className="mt-6 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)] bg-white">
            {FAQS.map(([question, answer]) => (
              <details key={question} className="group p-5 sm:p-6">
                <summary className="cursor-pointer list-none pr-6 font-serif text-lg font-medium marker:hidden">{t(question)}</summary>
                <p className="mt-3 text-sm leading-7 text-[var(--color-slate)]">{t(answer)}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 rounded-3xl bg-[var(--color-ink)] p-7 text-white sm:p-9">
            <h2 className="font-serif text-2xl">{t("ctaTitle")}</h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-white/75">{t("ctaBody")}</p>
            <Link href="/diamonds" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-ink)] hover:bg-[var(--color-stone)]">{t("ctaBrowse")} <ArrowUpRight className="size-4" /></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
