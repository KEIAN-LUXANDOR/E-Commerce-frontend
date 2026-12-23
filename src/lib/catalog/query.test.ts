import { expect, test } from "vitest";
import { countActiveFilters, parseShopParams, toApiSearch, toShopSearch } from "./query";

test("fancy colours survive the shop URL and use the backend fancy colour filter", () => {
  const { query } = parseShopParams({ fancyColor: ["pink,blue", "pink,invalid"], color: "D", page: "2" });
  expect(query.fancyColor).toEqual(["PINK", "BLUE"]);
  expect(query.color).toBeUndefined();
  const api = new URLSearchParams(toApiSearch(query));
  expect(api.get("colorType")).toBe("FANCY");
  expect(api.get("fancyColor")).toBe("PINK,BLUE");
  expect(api.has("color")).toBe(false);
  expect(countActiveFilters(query)).toBe(1);
  expect(toShopSearch(query)).toBe("?fancyColor=pink%2Cblue&page=2");
});

test("white colour grade links still work and unknown fancy colours are omitted", () => {
  const { query } = parseShopParams({ color: "D,F", fancyColor: "unknown" });
  const api = new URLSearchParams(toApiSearch(query));
  expect(api.get("color")).toBe("D,F");
  expect(api.get("colorType")).toBe("WHITE");
  expect(api.has("fancyColor")).toBe(false);
});
