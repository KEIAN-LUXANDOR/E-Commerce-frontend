import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import { mergeMessages } from "@/i18n/mergeMessages";
import { FindYourDiamond } from "./HomeMotion";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import fr from "@/messages/fr.json";
import de from "@/messages/de.json";
import ar from "@/messages/ar.json";
import zhCN from "@/messages/zh-CN.json";
import ja from "@/messages/ja.json";
import ptBR from "@/messages/pt-BR.json";
import itMessages from "@/messages/it.json";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const localizedHomeCopy = [
  { locale: "en", messages: mergeMessages(en, en), start: "Start here", sizeTab: "By size", size: "Under 1 carat" },
  { locale: "es", messages: mergeMessages(en, es), start: "Empiece aquí", sizeTab: "Por tamaño", size: "Menos de 1 quilate" },
  { locale: "fr", messages: mergeMessages(en, fr), start: "Commencez ici", sizeTab: "Par poids", size: "Moins de 1 carat" },
  { locale: "de", messages: mergeMessages(en, de), start: "Hier starten", sizeTab: "Nach Größe", size: "Unter 1 Karat" },
  { locale: "ar", messages: mergeMessages(en, ar), start: "ابدأ من هنا", sizeTab: "حسب الوزن", size: "أقل من قيراط واحد" },
  { locale: "zh-CN", messages: mergeMessages(en, zhCN), start: "从这里开始", sizeTab: "按克拉", size: "1 克拉以下" },
  { locale: "ja", messages: mergeMessages(en, ja), start: "ここから始めましょう", sizeTab: "カラットから", size: "1カラット未満" },
  { locale: "pt-BR", messages: mergeMessages(en, ptBR), start: "Comece por aqui", sizeTab: "Por quilates", size: "Menos de 1 quilate" },
  { locale: "it", messages: mergeMessages(en, itMessages), start: "Inizia da qui", sizeTab: "Per caratura", size: "Meno di 1 carato" },
];

describe("FindYourDiamond localization", () => {
  it.each(localizedHomeCopy)("renders localized content for $locale", ({ locale, messages, start, sizeTab, size }) => {
    render(
      <NextIntlClientProvider locale={locale} messages={messages}>
        <FindYourDiamond />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText(start)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: sizeTab }));
    expect(screen.getByText(size)).toBeInTheDocument();
  });
});
