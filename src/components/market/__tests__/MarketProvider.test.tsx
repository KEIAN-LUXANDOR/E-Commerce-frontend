import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MarketProvider, useMarket } from "@/components/market/MarketProvider";

function MarketDetails() {
  const market = useMarket();
  return (
    <div>
      <p>{market.countryCode}</p>
      <p>{market.country.name}</p>
      <p>{market.currency}</p>
      <p>{market.hydrated ? "hydrated" : "not hydrated"}</p>
      <button onClick={() => market.setCountryCode("CA")}>Choose Canada</button>
      <button onClick={() => market.setCountryCode("invalid")}>Choose invalid</button>
    </div>
  );
}

function renderMarket() {
  return render(
    <MarketProvider>
      <MarketDetails />
    </MarketProvider>,
  );
}

beforeEach(() => {
  document.cookie = "kl_market_country=; Path=/; Max-Age=0";
});

afterEach(() => {
  document.cookie = "kl_market_country=; Path=/; Max-Age=0";
});

describe("MarketProvider", () => {
  it("uses the default market and persists valid selections to the cookie", () => {
    renderMarket();
    expect(screen.getByText("US")).toBeInTheDocument();
    expect(screen.getByText("United States")).toBeInTheDocument();
    expect(screen.getByText("USD")).toBeInTheDocument();
    expect(screen.getByText("hydrated")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Choose Canada" }));
    expect(screen.getByText("CA")).toBeInTheDocument();
    expect(screen.getByText("Canada")).toBeInTheDocument();
    expect(document.cookie).toContain("kl_market_country=CA");

    fireEvent.click(screen.getByRole("button", { name: "Choose invalid" }));
    expect(screen.getByText("CA")).toBeInTheDocument();
    expect(document.cookie).toContain("kl_market_country=CA");
  });

  it("normalizes valid cookie values and falls back for malformed or unsupported values", () => {
    document.cookie = "kl_market_country=in; Path=/";
    const { unmount } = renderMarket();
    expect(screen.getByText("IN")).toBeInTheDocument();
    expect(screen.getByText("India")).toBeInTheDocument();

    unmount();
    document.cookie = "kl_market_country=not-a-country; Path=/";
    renderMarket();
    expect(screen.getByText("US")).toBeInTheDocument();
  });
});
