import * as React from "react";
import type { Metadata } from "next";
import { AddressBook } from "@/components/auth/AddressBook";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return { title: t("addressesTitle"), description: t("addressesDescription") };
}

export default async function AccountAddressesPage() {
  const t = await getTranslations("Customer.Account");
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-normal text-ink">{t("deliveryAddresses")}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate">
          {t("addressDescription")}
        </p>
      </div>

      <div className="border-y border-line py-6 md:py-8">
        <AddressBook />
      </div>
    </div>
  );
}
