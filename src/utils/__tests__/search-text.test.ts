import { describe, expect, it } from "vitest";
import { parseDiamondSearchText } from "@/lib/catalog/search-text";

describe("diamond search text", () => {
  it("extracts carat, grades, origin, and budget", () => {
    const filters = parseDiamondSearchText("1.5 ct oval lab F VS1 under $5k");
    expect(filters.minCarat).toBeCloseTo(1.45);
    expect(filters.maxCarat).toBeCloseTo(1.55);
    expect(filters.shape).toEqual(["OVAL"]);
    expect(filters.origin).toBe("LAB_GROWN");
    expect(filters.color).toEqual(["F"]);
    expect(filters.clarity).toEqual(["VS1"]);
    expect(filters.maxPrice).toBe(500_000);
  });

  it("keeps the original query and accepts empty input", () => {
    expect(parseDiamondSearchText("")).toEqual({});
    expect(parseDiamondSearchText("diamond").q).toBe("diamond");
  });
});
