import type { Metadata } from "next";
import { CartView } from "@/components/checkout/CartView";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return { title: t("cartTitle"), description: t("cartDescription") };
}

export default async function CartPage() {
  const t = await getTranslations("Customer.Pages");
  return (
    <div className="page pb-16 pt-8">
      <h1 className="text-4xl sm:text-5xl">{t("cartTitle")}</h1>
      <CartView />
    </div>
  );
}
