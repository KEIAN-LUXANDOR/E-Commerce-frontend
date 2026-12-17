import * as React from "react";
import type { Metadata } from "next";
import { OrderHistory } from "@/components/account/order-history";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return { title: t("ordersTitle"), description: t("ordersDescription") };
}

export default async function AccountOrdersPage() {
  const t = await getTranslations("Customer.Account");
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-normal text-ink">{t("yourOrders")}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate">
          {t("ordersDescription")}
        </p>
      </div>

      <OrderHistory />
    </div>
  );
}
