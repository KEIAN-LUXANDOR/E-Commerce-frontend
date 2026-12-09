import { describe, expect, it } from "vitest";
import { getMarketCountry, getMarketLocale, isMarketCountryCode } from "@/lib/market/countries";

describe("market country utilities", () => {
  it("recognises configured markets case-insensitively", () => {
    expect(isMarketCountryCode("gb")).toBe(true);
    expect(isMarketCountryCode("XX")).toBe(false);
    expect(getMarketCountry("gb").name).toBe("United Kingdom");
  });

  it("uses documented fallbacks for unknown markets", () => {
    expect(getMarketCountry("XX").code).toBe("US");
    expect(getMarketLocale("IN")).toBe("en-IN");
  });
});
