"use client";

import { Link } from "@/i18n/navigation";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { site, whatsappLink } from "@/lib/site";

/** Shown when a page fails to load (for example, the API is down). */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    // Phase F7: send to Application Insights instead of the console
    console.error(error);
  }, [error]);

  const t = useTranslations("Customer.Pages");
  const common = useTranslations("Customer.Common");
  const waHref = whatsappLink(`Hello ${site.name}, a page on your website isn't loading.`);

  return (
    <div className="page max-w-2xl py-20">
      <h1 className="text-4xl">{t("errorTitle")}</h1>
      <p className="mt-4 text-lg text-slate">
        {t("errorText")}
      </p>
      {error.digest && <p className="mt-2 text-sm text-slate">{t("referenceLabel")} {error.digest}</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">
          {common("retry")}
        </button>
        <Link href="/" className="btn btn-secondary">
          {t("backHome")}
        </Link>
        {waHref ? (
          <a href={waHref} className="btn" target="_blank" rel="noopener noreferrer">
            {t("messageUsWhatsapp")}
          </a>
        ) : (
          <Link href="/contact" className="btn">
            {common("contactUs")}
          </Link>
        )}
      </div>
    </div>
  );
}
