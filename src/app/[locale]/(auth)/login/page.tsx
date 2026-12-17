
import type { Metadata } from "next";
import { ShieldCheck, Sparkles } from "lucide-react";

import { LoginForm } from "@/components/auth/LoginForm";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return { title: t("loginTitle"), description: t("loginDescription") };
}

export default async function LoginPage() {
  const t = await getTranslations("Customer.Auth");
  const pages = await getTranslations("Customer.Pages");
  return (
    <div className="w-full min-w-0 space-y-6 sm:space-y-7">
      {/* Login heading */}
      <header className="space-y-3 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-stone px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate">
          <span className="size-1.5 rounded-full bg-loupe" />
          {t("clientAuthentication")}
        </div>

        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            {t("signIn")}
          </h1>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate">
            {t("signInSubtitle")}
          </p>
        </div>
      </header>

      {/* Existing authentication form */}
      <LoginForm />

      {/* Trust information */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-line pt-5 text-[11px] leading-5 text-muted">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 shrink-0 text-ok" />
          {pages("loginSecurity")}
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="size-3.5 shrink-0 text-brand-accent" />
          {t("verifiedVaultRecords")}
        </span>
      </div>
    </div>
  );
}
