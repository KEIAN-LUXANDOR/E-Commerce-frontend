import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import { FindYourDiamond } from "./HomeMotion";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import fr from "@/messages/fr.json";
import de from "@/messages/de.json";
import ar from "@/messages/ar.json";

const localizedHomeCopy = [
  { locale: "en", messages: en, start: "Start here", sizeTab: "By size", size: "1 to 2 carats" },
  { locale: "es", messages: es, start: "Empiece aquí", sizeTab: "Por tamaño", size: "De 1 a 2 quilates" },
  { locale: "fr", messages: fr, start: "Commencez ici", sizeTab: "Par poids", size: "De 1 à 2 carats" },
  { locale: "de", messages: de, start: "Hier starten", sizeTab: "Nach Größe", size: "1 bis 2 Karat" },
  { locale: "ar", messages: ar, start: "ابدأ من هنا", sizeTab: "حسب الوزن", size: "من 1 إلى 2 قيراط" },
];

describe("FindYourDiamond localization", () => {
  it.each(localizedHomeCopy)("renders and switches localized content for $locale", ({ locale, messages, start, sizeTab, size }) => {
    const { unmount } = render(
      <NextIntlClientProvider locale={locale} messages={messages}>
        <FindYourDiamond />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText(start)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: sizeTab }));
    expect(screen.getByText(size)).toBeInTheDocument();
    unmount();
  });
});
