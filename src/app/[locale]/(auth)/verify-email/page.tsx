
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { ApiError } from "@/lib/api/client";
import { verifyEmail } from "@/lib/api/auth";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Metadata");
  return {
    title: t("verifyEmailTitle"),
    robots: { index: false, follow: false },
  };
}

type Props = PageProps<"/[locale]/verify-email">;

export default async function VerifyEmailPage({ searchParams }: Props) {
  const seller = await getTranslations("Seller");
  const t = await getTranslations("Customer.Auth");
  return (
    <div className="w-full min-w-0 space-y-7 text-center">
      <header className="space-y-3">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-stone px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate">
          <ShieldCheck className="size-3.5 text-loupe" />
          {t("accountSecurity")}
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            {t("verifyEmail")}
          </h1>
          <p className="mx-auto max-w-sm text-sm leading-6 text-slate">
            {seller("verify")}
          </p>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="space-y-3 rounded-xl border border-line bg-stone/50 px-5 py-8">
            <div className="skeleton mx-auto size-9 rounded-full" />
            <div className="skeleton mx-auto h-3 w-3/4 rounded" />
            <div className="skeleton mx-auto h-2.5 w-1/2 rounded" />
          </div>
        }
      >
        <VerifyEmailContent searchParams={searchParams} />
      </Suspense>

      <div className="space-y-4">
        <Link
          href="/login"
          className="btn btn-primary group inline-flex w-full items-center justify-center gap-2 py-3 text-xs font-semibold uppercase tracking-[0.14em]"
        >
          {seller("customer")}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Link className="block text-sm underline" href="/seller/login">{seller("login")}</Link>
        <p className="text-xs leading-5 text-muted">
          {t("needVerificationLink")} {" "}
          <Link
            href="/register"
            className="font-medium text-loupe underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t("createAccount")}
          </Link>
        </p>
      </div>
    </div>
  );
}

async function VerifyEmailContent({
  searchParams,
}: Pick<Props, "searchParams">) {
  const sp = await searchParams;
  const t = await getTranslations("Customer.Auth");
  const token = Array.isArray(sp.token) ? sp.token[0] : sp.token;

  let message: string;
  let verified = false;

  if (!token) {
    message =
      t("resendVerification");
  } else {
    try {
      const response = await verifyEmail(token);
      message = response.message;
      verified = true;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      message = error.message;
    }
  }

  return (
    <div
      role={verified ? "status" : "alert"}
      aria-live={verified ? "polite" : "assertive"}
      className={`space-y-4 rounded-xl border px-5 py-6 sm:px-6 ${
        verified
          ? "border-ok/25 bg-ok-bg"
          : "border-out/20 bg-out-bg"
      }`}
    >
      <div
        className={`mx-auto flex size-12 items-center justify-center rounded-full ${
          verified ? "bg-ok/10" : "bg-out/10"
        }`}
      >
        {verified ? (
          <CheckCircle2 className="size-6 text-ok" />
        ) : (
          <ShieldAlert className="size-6 text-out" />
        )}
      </div>

      <div className="space-y-2">
        <h2
          className={`font-serif text-xl font-medium tracking-tight ${
            verified ? "text-ink" : "text-out"
          }`}
        >
          {verified ? t("verificationSent") : t("verifyEmail")}
        </h2>

        <p className="mx-auto max-w-sm text-sm leading-6 text-slate">
          {message}
        </p>
      </div>

      {verified && (
        <div className="border-t border-ok/15 pt-3">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ok">
            {t("accountSecurity")}
          </p>
        </div>
      )}
    </div>
  );
}
