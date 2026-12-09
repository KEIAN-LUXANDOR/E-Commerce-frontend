import { describe, expect, it } from "vitest";
import { formatMajorCurrency, formatMinorCurrency } from "@/lib/market/currency";

describe("market currency formatting", () => {
  it("formats minor and major USD amounts", () => {
    expect(formatMinorCurrency(123456)).toBe("$1,234.56");
    expect(formatMajorCurrency(12.5)).toContain("12.50");
  });

  it("handles non-finite amounts without throwing", () => {
    expect(formatMinorCurrency(Number.NaN)).toBe("");
    expect(formatMajorCurrency(Number.POSITIVE_INFINITY)).toBe("");
  });
});
