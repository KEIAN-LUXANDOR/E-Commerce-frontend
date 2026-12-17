import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Pages");
  return { title: t("legacyDiamondTitle") };
}

type Props = PageProps<"/[locale]/product/[slug]">;

export default function LegacyProductPage(props: Props) {
  return (
    <Suspense fallback={null}>
      <LegacyProductRedirect {...props} />
    </Suspense>
  );
}

async function LegacyProductRedirect({ params }: Props): Promise<never> {
  const { slug } = await params;

  redirect(`/diamond/${encodeURIComponent(slug)}`);
}