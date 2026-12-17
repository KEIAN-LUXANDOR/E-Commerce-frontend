import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MarketSelector } from "./MarketSelector";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  setCountryCode: vi.fn(),
}));

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string, values?: { currency: string }) => {
    const messages: Record<string, string> = {
      label: "Language and currency",
      language: "Language",
      region: "Shopping region",
      pricesIn: `Prices in ${values?.currency ?? ""}`,
    };
    return messages[key];
  },
}));

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/diamonds",
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock("@/components/market/MarketProvider", () => ({
  useMarket: () => ({
    countryCode: "US",
    country: { code: "US", name: "United States" },
    currency: "USD",
    setCountryCode: mocks.setCountryCode,
  }),
}));

describe("MarketSelector", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("exposes exactly the nine approved language choices", () => {
    const { container } = render(<MarketSelector compact />);
    const details = container.querySelector("details");
    fireEvent.click(details!.querySelector("summary")!);
    const options = Array.from(screen.getByLabelText("Language").querySelectorAll("option"));
    expect(options.map((option) => option.value)).toEqual([
      "en", "es", "fr", "de", "ar", "zh-CN", "ja", "pt-BR", "it",
    ]);
  });

  it("preserves the current path, query and hash when changing language", async () => {
    window.history.replaceState({}, "", "/diamonds?sort=price#shape");
    const { container } = render(<MarketSelector compact />);
    const details = container.querySelector("details");

    expect(details).not.toBeNull();
    fireEvent.click(details!.querySelector("summary")!);
    expect(details!.open).toBe(true);
    expect(screen.getByLabelText("Shopping region")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Language"), {
      target: { value: "pt-BR" },
    });

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith(
        "/diamonds?sort=price#shape",
        { locale: "pt-BR" },
      );
    });
  });
});
