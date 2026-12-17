import { describe, expect, it } from "vitest";
import { resolveMarketSnapshot } from "./MarketProvider";

describe("resolveMarketSnapshot", () => {
  it("keeps the customer's saved market ahead of the detected suggestion", () => {
    expect(resolveMarketSnapshot("GB", "DE")).toBe("GB:saved");
    expect(resolveMarketSnapshot("gb", "de")).toBe("GB:saved");
  });

  it("uses a supported detected market when no saved choice exists", () => {
    expect(resolveMarketSnapshot(null, "DE")).toBe("DE:detected");
  });

  it("falls back to the default for invalid cookies", () => {
    expect(resolveMarketSnapshot("ZZ", "T1")).toBe("US:default");
  });
});
