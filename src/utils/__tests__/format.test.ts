import { describe, expect, it } from "vitest";
import { addDays, formatCarat, formatDate, formatGrams, formatPrice } from "@/lib/format";

describe("format utilities", () => {
  it("formats product measurements and currency", () => {
    expect(formatCarat(1.5)).toBe("1.50 ct");
    expect(formatGrams(2)).toBe("2.00 g");
    expect(formatPrice(1234)).toContain("12.34");
  });

  it("handles date arithmetic and invalid dates", () => {
    expect(addDays(new Date(2024, 0, 1), 2).getDate()).toBe(3);
    expect(formatDate("not-a-date")).toBe("");
    expect(formatDate(null)).toBe("");
  });
});
