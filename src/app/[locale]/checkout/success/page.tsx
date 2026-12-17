import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { OrderDetail } from "@/components/orders/OrderDetail";
import { CheckCircle2, Truck, Package } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Orders");
  return { title: t("orderConfirmedEyebrow"), description: t("orderReservedText") };
}

export default async function CheckoutSuccessPage({
  searchParams,
}: Pick<PageProps<"/[locale]/checkout/success">, "searchParams">) {
  const t = await getTranslations("Customer.Orders");
  return (
    <Suspense fallback={<main className="page py-12"><p role="status" className="text-sm text-slate">{t("orderConfirmationLoading")}</p></main>}>
      <CheckoutStatus searchParams={searchParams} />
    </Suspense>
  );
}

async function CheckoutStatus({
  searchParams,
}: Pick<PageProps<"/[locale]/checkout/success">, "searchParams">) {
  const t = await getTranslations("Customer.Orders");
  const params = await searchParams;
  const orderNumber = Array.isArray(params.order) ? params.order[0] : params.order;

  if (!orderNumber) {
    return (
      <main className="page mx-auto max-w-xl space-y-4 py-12 text-center">
        <h1 className="font-serif text-3xl font-medium text-ink">{t("noOrderFound")}</h1>
        <p className="text-sm text-slate">{t("completeCheckoutOrLogin")}</p>
        <Link href="/diamonds" className="btn btn-primary mt-4 inline-flex px-6 py-3 text-xs uppercase tracking-widest">{t("browseDiamonds")}</Link>
      </main>
    );
  }

  return (
    <main className="page space-y-8 py-12 sm:py-16">
      <section className="space-y-4 border border-line bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-3"><CheckCircle2 className="size-8 shrink-0 text-ok" /><div><p className="eyebrow">{t("orderConfirmedEyebrow")}</p><h1 className="font-serif text-2xl font-medium text-ink sm:text-3xl">{t("orderConfirmedHeading", { orderNumber })}</h1></div></div>
        <p className="max-w-2xl text-xs leading-relaxed text-slate">{t("orderReservedText")}</p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link href={`/order-tracking?order=${encodeURIComponent(orderNumber)}`} className="btn btn-primary flex items-center gap-2 text-xs uppercase tracking-wider"><Truck className="size-4" />{t("trackConsignment")}</Link>
          <Link href={`/account/orders/${encodeURIComponent(orderNumber)}`} className="btn btn-secondary flex items-center gap-2 text-xs uppercase tracking-wider"><Package className="size-4" />{t("viewAccountDossier")}</Link>
        </div>
      </section>
      <OrderDetail id={orderNumber} />
    </main>
  );
}
