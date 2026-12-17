import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import enMessages from "../messages/en.json";
import { mergeMessages } from "./mergeMessages";
import { routing, type Locale } from "./routing";

type MessageModule = { default: Record<string, unknown> };

const messageLoaders: Record<Locale, () => Promise<MessageModule>> = {
  en: () => import("../messages/en.json"),
  es: () => import("../messages/es.json"),
  fr: () => import("../messages/fr.json"),
  de: () => import("../messages/de.json"),
  ar: () => import("../messages/ar.json"),
  "zh-CN": () => import("../messages/zh-CN.json"),
  ja: () => import("../messages/ja.json"),
  "pt-BR": () => import("../messages/pt-BR.json"),
  it: () => import("../messages/it.json"),
};

export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;

  if (!hasLocale(routing.locales, requestedLocale)) {
    notFound();
  }

  const localeMessages = (await messageLoaders[requestedLocale]()).default;
  const messages = mergeMessages(
    enMessages as unknown as Parameters<typeof mergeMessages>[0],
    localeMessages as Parameters<typeof mergeMessages>[1],
  );

  return {
    locale: requestedLocale,
    messages,
  };
});
