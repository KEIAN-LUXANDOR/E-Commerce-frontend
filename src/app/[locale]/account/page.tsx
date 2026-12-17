import * as React from "react";
import type { Metadata } from "next";
import { ProfileEditor } from "@/components/account/ProfileEditor";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return { title: t("profileTitle"), description: t("profileDescription") };
}

export default async function AccountPage() {
  const t = await getTranslations("Customer.Account");
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h2 className="font-serif text-3xl font-normal text-ink">{t("personalProfile")}</h2>
        <p className="mt-1 text-sm text-slate">{t("profileDescription")}</p>
      </div>
      <ProfileEditor />
    </div>
  );
}