import { CustomerGuard } from "@/components/seller/CustomerGuard";
import type { Metadata } from "next";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return { title: t("checkoutTitle"), description: t("checkoutDescription") };
}

export default async function CheckoutPage() {
  const t = await getTranslations("Customer.Pages");
  return (
    <CustomerGuard>
       <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="mb-8 text-3xl font-semibold text-slate-900">
          {t("checkoutTitle")}
        </h1>

        <CheckoutFlow />
      </main>
    </CustomerGuard>
  );
}
