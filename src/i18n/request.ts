import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing, type Locale } from "./routing";

const messageLoaders: Record<
  Locale,
  () => Promise<{ default: typeof import("../messages/en.json") }>
> = {
  en: () => import("../messages/en.json"),
  es: () => import("../messages/es.json"),
  fr: () => import("../messages/fr.json"),
  de: () => import("../messages/de.json"),
  ar: () => import("../messages/ar.json"),
};

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return {
    locale,
    messages: (await messageLoaders[locale]()).default,
  };
});
