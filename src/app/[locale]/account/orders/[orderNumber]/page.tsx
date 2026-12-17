import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { OrderDetail } from "@/components/orders/OrderDetail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Orders");
  return { title: t("orderDetailsMetaTitle") };
}

export default function OrderPage(props: PageProps<"/[locale]/account/orders/[orderNumber]">) {
  return (
    <Suspense fallback={<div className="skeleton h-64" />}>
      <OrderContent {...props} />
    </Suspense>
  );
}

async function OrderContent({ params }: PageProps<"/[locale]/account/orders/[orderNumber]">) {
  const { orderNumber } = await params;
  return <OrderDetail id={decodeURIComponent(orderNumber)} />;
}
