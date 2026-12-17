import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ContentPage } from "@/components/common/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Education");
  return { title: t("fourCsTitle"), description: t("fourCsIntro") };
}

export default async function FourCsPage() {
  const t = await getTranslations("Customer.Education");
  const sections = [
    ["cutTitle", "cutBody", "cutTip"],
    ["colourTitle", "colourBody", "nearColourlessBody"],
    ["clarityTitle", "clarityBody", "clarityTip"],
    ["caratTitle", "caratBody", "caratTip"],
  ] as const;
  return (
    <ContentPage eyebrow={t("guideEyebrow")} title={t("fourCsTitle")} intro={t("fourCsIntro")} crumbs={[{ name: t("home"), href: "/" }, { name: t("education"), href: "/education" }]}>
      <div className="space-y-8">
        {sections.map(([title, body, tip], index) => (
          <section key={title} className="space-y-3">
            <h2>{index + 1}. {t(title)}</h2>
            <p>{t(body)}</p>
            <p><strong>{t("atelierTip")}:</strong> {t(tip)}</p>
          </section>
        ))}
        <div className="border border-line bg-surface p-6">
          <h2>{t("budgetTitle")}</h2>
          <ol>{["budget1", "budget2", "budget3", "budget4"].map((key) => <li key={key}>{t(key)}</li>)}</ol>
          <Link href="/diamonds" className="mt-5 inline-flex rounded-full bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white">{t("browse")}</Link>
        </div>
      </div>
    </ContentPage>
  );
}
