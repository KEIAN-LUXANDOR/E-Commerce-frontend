"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { showToast } from "@/lib/stores";
import { isEnabled } from "@/config/features";
import { subscribeNewsletter } from "@/lib/api/support";

/**
 * Newsletter sign-up with explicit consent (required under India's DPDP Act).
 */
export function NewsletterForm() {
  const t = useTranslations("Newsletter");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const enabled = isEnabled("newsletter");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!enabled) {
      setError(t("unavailable"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("invalidEmail"));
      return;
    }
    if (!consent) {
      setError(t("consentRequired"));
      return;
    }

    setBusy(true);
    setError(undefined);
    try {
      await subscribeNewsletter(email.trim());
      setEmail("");
      setConsent(false);
      showToast(t("success"), { tone: "success" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("failure"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate className="mt-4 space-y-3" onSubmit={submit}>
      <div className="flex gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          {t("email")}
        </label>
        <input
          id="newsletter-email"
          type="email"
          autoComplete="email"
          placeholder={t("email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!enabled || busy}
          aria-invalid={!!error}
          aria-describedby={error ? "newsletter-error" : undefined}
          className="field text-sm bg-surface text-ink border border-line disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!enabled || busy}
          className="btn btn-bronze shrink-0 disabled:opacity-60 text-xs uppercase tracking-wider"
        >
          {busy ? t("subscribing") : t("subscribe")}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs text-white/70 select-none">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          disabled={!enabled || busy}
          className="mt-0.5 size-3.5 accent-ink disabled:opacity-60"
        />
        <span>{t("consent")}</span>
      </label>
      {error && (
        <p id="newsletter-error" className="text-xs text-out">
          {error}
        </p>
      )}
      {!enabled && (
        <p className="text-[11px] text-white/60 italic">
          {t("comingSoon")}
        </p>
      )}
    </form>
  );
}

export default NewsletterForm;
