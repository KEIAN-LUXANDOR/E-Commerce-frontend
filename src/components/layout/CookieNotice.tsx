"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { createLocalStore } from "@/lib/local-store";

const consentStore = createLocalStore<"unset" | "all" | "essential">("ad.cookie-consent.v1", "unset");

/** Optional analytics may load only after the visitor grants full cookie consent. */
export const useCookieConsent = consentStore.useValue;

/** Asks once whether optional analytics cookies are allowed. Essential cookies (session, cart) are always on. */
export function CookieNotice() {
  const t = useTranslations("CookieNotice");
  const consent = consentStore.useValue();
  if (consent !== "unset") return null;
  return (
    <div role="region" aria-label="Cookie choices" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
      <div className="page flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate">
          {t("message")} <Link href="/privacy" className="link">{t("privacy")}</Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => consentStore.set("essential")}>
            {t("essentialOnly")}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => consentStore.set("all")}>
            {t("allowAll")}
          </button>
        </div>
      </div>
    </div>
  );
}
