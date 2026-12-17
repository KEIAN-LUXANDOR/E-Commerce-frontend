"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition, type ChangeEvent } from "react";
import { ChevronDown, Globe2 } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";
import { MARKET_GROUPS } from "@/lib/market/countries";
import { useMarket } from "@/components/market/MarketProvider";

const languageNames: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  ar: "العربية",
  "zh-CN": "简体中文",
  ja: "日本語",
  "pt-BR": "Português (Brasil)",
  it: "Italiano",
};

interface MarketSelectorProps {
  compact?: boolean;
  className?: string;
  labelClassName?: string;
}

export function MarketSelector({
  compact = false,
  className = "",
  labelClassName = "text-slate",
}: MarketSelectorProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("MarketSelector");
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { countryCode, country, currency, source, setCountryCode } = useMarket();

  function handleLanguageChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextLocale = event.target.value as Locale;
    if (!locales.includes(nextLocale) || nextLocale === locale) return;

    const currentUrl = `${pathname}${window.location.search}${window.location.hash}`;
    startTransition(() => router.replace(currentUrl, { locale: nextLocale }));
  }

  return (
    <div className={`${compact ? "inline-flex shrink-0" : "flex w-full flex-col gap-2"} ${className}`}>
      {!compact && (
        <span className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${labelClassName}`}>
          {t("label")}
          {t("label")}
          {source === "detected" && <span className="normal-case tracking-normal"> · suggested from your location</span>}
        </span>
      )}

      <details className={`group relative ${compact ? "" : "w-full"}`}>
        <summary
          aria-label={`${t("label")}: ${languageNames[locale]}, ${country.name}, ${t("pricesIn", { currency })}`}
          className={[
            "flex h-10 w-full cursor-pointer list-none items-center gap-2 rounded-full",
            "border border-line bg-white px-3 text-xs font-medium text-ink shadow-sm",
            "outline-none transition-colors hover:border-brand-accent/50",
            "focus-visible:border-brand-accent focus-visible:ring-2 focus-visible:ring-brand-accent/15",
            compact ? "max-w-[172px]" : "",
          ].join(" ")}
        >
          <Globe2 aria-hidden="true" className="h-4 w-4 shrink-0 text-brand-accent" strokeWidth={1.6} />
          <span className="min-w-0 flex-1 truncate">
            {compact ? `${locale.toUpperCase()} · ${currency}` : `${languageNames[locale]} · ${country.name} (${currency})`}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-slate transition-transform group-open:rotate-180"
            strokeWidth={1.6}
          />
        </summary>

        <div
          className={[
            "z-50 rounded-xl border border-line bg-white p-4 text-ink shadow-xl",
            compact ? "absolute right-0 top-full mt-2 w-72 max-w-[85vw]" : "mt-2 w-full",
          ].join(" ")}
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate">
              {t("language")}
            </span>
            <select
              aria-label={t("language")}
              value={locale}
              onChange={handleLanguageChange}
              disabled={isPending}
              className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 disabled:opacity-65"
            >
              {locales.map((item) => (
                <option key={item} value={item}>
                  {languageNames[item]}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-4 flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate">
              {t("region")} · {t("pricesIn", { currency })}
            </span>
            <select
              aria-label={t("region")}
              value={countryCode}
              onChange={(event) => setCountryCode(event.target.value)}
              className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15"
            >
              {MARKET_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.countries.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name} · {currency}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        </div>
      </details>
    </div>
  );
}

export default MarketSelector;
