"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { getSeller } from "@/lib/api/sellers";
import { logout } from "@/lib/api/auth";
import { ApiError, clearCsrfToken } from "@/lib/api/client";
import { sessionStore } from "@/lib/session";
import type { Seller } from "@/lib/types/seller";

export default function SellerProfile() {
  const t = useTranslations("Seller");
  const locale = useLocale();
  const router = useRouter();
  const [profile, setProfile] = useState<Seller>();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<"wrong" | "failed">();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getSeller(signal).then(result => {
      if (!signal.aborted) setProfile(result);
    }).catch(err => {
      if (signal.aborted) return;
      if (err instanceof ApiError && (err.status === 401 || err.code === "SELLER_SUSPENDED")) {
        clearCsrfToken();
        sessionStore.clear();
        router.replace("/seller/login?reason=" + (err.status === 401 ? "expired" : "suspended"));
        return;
      }
      setError(err instanceof ApiError && err.status === 403 ? "wrong" : "failed");
    });
    return () => controller.abort();
  }, [router, attempt]);

  async function signOut() {
    setBusy(true);
    try {
      await logout();
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        setError("failed");
        setBusy(false);
        return;
      }
    }
    sessionStore.clear();
    setProfile(undefined);
    router.replace("/seller/login");
  }

  if (!profile) return <div className="space-y-4">
    <h1 className="font-serif text-4xl">{t("profile")}</h1>
    <p role="status">{t(error ?? "loading")}</p>
    {error === "wrong" && <Link className="underline" href="/account">{t("customer")}</Link>}
    {error === "failed" && <button className="btn btn-primary" onClick={() => {
      setError(undefined);
      setAttempt(n => n + 1);
    }}>{t("retry")}</button>}
  </div>;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const fields = ["fullName", "email", "phone", "country", "city", "gstNumber", "website", "about",
    "appliedAt", "reviewedAt", "reviewNote"] as const;
  return (
    <div className="space-y-6">
      <h1 className="break-words font-serif text-4xl">{profile.businessName}</h1>
      <p className="text-sm">{t("profile")} · <span className="text-emerald-800">{t("approved")}</span></p>
      <dl className="divide-y divide-line border-y border-line">
        {fields.map(key => {
          const value = profile[key];
          if (!value) return null;
          return <div className="grid gap-1 py-3 text-sm sm:grid-cols-3" key={key}>
            <dt className="text-slate">{t(key)}</dt>
            <dd className="whitespace-pre-wrap break-words sm:col-span-2" dir="auto">
              {key === "appliedAt" || key === "reviewedAt" ? date.format(new Date(value)) : value}
            </dd>
          </div>;
        })}
      </dl>
      {error && <p role="alert">{t(error)}</p>}
      <button className="btn btn-primary" disabled={busy} onClick={signOut}>{t("logout")}</button>
    </div>
  );
}
