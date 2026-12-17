
import type { Metadata } from "next";
import { Sparkles, ShieldCheck } from "lucide-react";

import { RegisterForm } from "@/components/auth/RegisterForm";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return { title: t("registerTitle"), description: t("registerDescription") };
}

export default async function RegisterPage() {
  const t = await getTranslations("Customer.Auth");
  const pages = await getTranslations("Customer.Pages");
  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Registration heading */}
      <header className="space-y-3 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-stone px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate">
          <span className="size-1.5 rounded-full bg-loupe" />
          {t("clientAtelierAccess")}
        </div>

        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            {t("createAccount")}
          </h1>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate">
            {t("registerSubtitle")}
          </p>
        </div>
      </header>

      {/* Registration form */}
      <RegisterForm />

      {/* Trust information */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-line pt-5 text-[11px] leading-5 text-muted">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 shrink-0 text-ok" />
          {pages("registerCompliance")}
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="size-3.5 shrink-0 text-brand-accent" />
          {t("directAtelierPricing")}
        </span>
      </div>
    </div>
  );
}
