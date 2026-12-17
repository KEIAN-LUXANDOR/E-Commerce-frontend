import { Link } from "@/i18n/navigation";
import { ShapeIcon } from "@/components/art/ShapeIcon";
import { SearchBox } from "@/components/layout/SearchBox";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Customer.Pages");
  return { title: t("pageNotFound") };
}

export default async function NotFound() {
  const t = await getTranslations("Customer.Pages");
  const catalog = await getTranslations("Customer.Catalog");
  const CATEGORY_LINKS = [
    { href: "/diamonds", label: catalog("allDiamonds") },
    { href: "/diamonds/natural", label: catalog("naturalCollection") },
    { href: "/diamonds/lab-grown", label: catalog("labCollection") },
  ];
  return (
    <div className="page grid gap-12 py-20 md:grid-cols-[1fr_auto] md:items-center">
      <div className="max-w-xl">
        <h1 className="text-4xl sm:text-5xl">{t("pageNotFound")}</h1>
        <p className="mt-4 text-lg text-slate">{t("pageNotFoundText")}</p>
        <SearchBox className="mt-8 max-w-md" />
        <ul className="mt-8 flex flex-wrap gap-2">
          {CATEGORY_LINKS.map((category) => (
            <li key={category.href}>
              <Link href={category.href} className="inline-block rounded-full border border-line bg-surface px-4 py-2 text-sm hover:border-ink">
                {category.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <ShapeIcon shape="PEAR" detailed className="mx-auto hidden size-64 text-line md:block" />
    </div>
  );
}
