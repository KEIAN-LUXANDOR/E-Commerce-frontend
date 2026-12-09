import { describe, expect, it } from "vitest";
import { formatMarketDate, formatMarketNumber } from "@/lib/market/locale";

describe("market locale formatting", () => {
  it("formats finite values using market conventions", () => {
    expect(formatMarketNumber(1234.5, "US")).toBe("1,234.5");
    expect(formatMarketNumber(Number.NaN, "US")).toBe("");
  });

  it("returns an empty date for missing or invalid values", () => {
    expect(formatMarketDate(null, "US")).toBe("");
    expect(formatMarketDate("invalid-date", "US")).toBe("");
  });
});
