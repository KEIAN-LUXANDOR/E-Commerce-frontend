import { describe, expect, it } from "vitest";
import { countActiveFilters, isFiltered, parseShopParams, toApiSearch, toShopSearch } from "@/lib/catalog/query";

describe("catalog query utilities", () => {
  it("parses allowed filters and converts page and price units", () => {
    const state = parseShopParams({ shape: "oval,invalid,pear", page: "2", minPrice: "1000", photo: "1" });
    expect(state.query.shape).toEqual(["OVAL", "PEAR"]);
    expect(state.query.page).toBe(1);
    expect(state.query.minPrice).toBe(100_000);
    expect(state.query.withImage).toBe(true);
  });

  it("serializes filters and counts active filter groups", () => {
    const query = parseShopParams({ shape: "oval", quickShip: "true" }).query;
    expect(countActiveFilters(query)).toBe(2);
    expect(toShopSearch(query)).toContain("shape=oval");
    expect(toShopSearch(query)).toContain("quickShip=1");
  });

  it("normalizes repeated and invalid parameters and serializes both URL formats", () => {
    const state = parseShopParams({
      q: "  oval  ",
      page: "2.8",
      minPrice: "invalid",
      maxPrice: "100.6",
      minCarat: "-1",
      maxCarat: "51",
      origin: "NATURAL,LAB_GROWN",
      shape: ["round,oval", "ROUND"],
      color: "D,invalid,D",
      cut: "very-good,ideal",
      photo: "true",
      quickShip: "1",
      sort: "price_asc",
      view: "list",
    }, "LAB_GROWN");

    expect(state).toMatchObject({
      view: "list",
      query: {
        q: "oval",
        origin: "LAB_GROWN",
        shape: ["ROUND", "OVAL"],
        color: ["D"],
        cut: ["VERY_GOOD", "IDEAL"],
        minPrice: undefined,
        maxPrice: 10100,
        minCarat: undefined,
        maxCarat: undefined,
        withImage: true,
        quickShip: true,
        sort: "price_asc",
        page: 1,
      },
    });

    expect(toApiSearch(state.query)).toContain("origin=LAB_GROWN");
    expect(toApiSearch(state.query)).toContain("shape=ROUND%2COVAL");
    expect(toApiSearch(state.query)).toContain("sort=price_asc");
    expect(toShopSearch(state.query, state.view, true)).toContain("origin=lab-grown");
    expect(toShopSearch(state.query, "grid", false)).not.toContain("origin=");
    expect(countActiveFilters(state.query)).toBe(6);
    expect(isFiltered(state.query)).toBe(true);
    expect(isFiltered({})).toBe(false);
    expect(toShopSearch({})).toBe("");
  });

  it("defaults invalid pagination and sort values and preserves safe flag behavior", () => {
    const state = parseShopParams({
      page: "-1",
      minPrice: "1000000001",
      maxPrice: "",
      shape: "unsupported",
      photo: "yes",
      quickShip: "false",
      sort: "unknown",
      view: "table",
    });
    expect(state.view).toBe("grid");
    expect(state.query).toMatchObject({
      page: 0,
      minPrice: undefined,
      maxPrice: undefined,
      shape: undefined,
      withImage: undefined,
      quickShip: undefined,
      sort: undefined,
    });
    expect(toApiSearch({ sort: "recommended", page: 0, size: 24 })).not.toContain("sort=");
  });
});
