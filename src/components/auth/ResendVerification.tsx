"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { resendVerification } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

export function ResendVerification({ email }: { email?: string }) {
  const auth = useTranslations("Customer.Auth");
  const t = useTranslations("Seller");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(false);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(false), 60_000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || cooldown) return;
    const address = email ?? String(new FormData(event.currentTarget).get("email") ?? "");
    setBusy(true);
    setError("");
    setSent(false);
    try {
      await resendVerification(address.trim().toLowerCase());
      // The API deliberately returns 202 even for unknown or already verified accounts.
      setSent(true);
      setCooldown(true);
    } catch (err) {
      setError(err instanceof ApiError && err.detail ? err.detail : t("failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 text-sm" aria-busy={busy}>
      {email ? <p className="break-all" dir="auto">{email}</p> : (
        <label className="block text-start">
          {t("email")}
          <input name="email" type="email" autoComplete="email" required maxLength={255}
            className="mt-2 w-full rounded-sm border border-line-strong bg-white p-3 text-base" />
        </label>
      )}
      <button disabled={busy || cooldown} className="font-medium underline underline-offset-4 disabled:opacity-60">
        {busy ? t("loading") : auth("resendVerification")}
      </button>
      {sent && <p role="status">{auth("resendSent")}</p>}
      {error && <p role="alert" className="text-out">{error}</p>}
    </form>
  );
}
