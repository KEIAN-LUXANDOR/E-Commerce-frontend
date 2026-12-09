import { describe, expect, it } from "vitest";
import { isInternationalConciergeMarket, isOnlineCheckoutAvailable } from "@/lib/market/rollout";

describe("market rollout rules", () => {
  it("allows checkout only for configured markets", () => {
    expect(isOnlineCheckoutAvailable("US")).toBe(true);
    expect(isOnlineCheckoutAvailable("XX")).toBe(false);
  });

  it("keeps India domestic and other markets concierge-led", () => {
    expect(isInternationalConciergeMarket("IN")).toBe(false);
    expect(isInternationalConciergeMarket("GB")).toBe(true);
  });
});
