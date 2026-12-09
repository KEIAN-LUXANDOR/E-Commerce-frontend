import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountNav } from "@/components/account/account-nav";
import { MarketSelector } from "@/components/market/MarketSelector";

const mocks = vi.hoisted(() => ({
  pathname: null as string | null,
  market: {
    countryCode: "CA",
    country: { name: "Canada" },
    currency: "USD",
    setCountryCode: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("@/components/market/MarketProvider", () => ({ useMarket: () => mocks.market }));

beforeEach(() => {
  mocks.pathname = null;
  mocks.market.setCountryCode.mockReset();
});

describe("AccountNav", () => {
  it("marks exact profile paths and nested account routes as active", () => {
    const { rerender } = render(<AccountNav className="account-tabs" />);
    expect(screen.getByRole("navigation", { name: "Account navigation" })).toHaveClass("account-tabs");
    expect(screen.getAllByRole("link").every((link) => !link.hasAttribute("aria-current"))).toBe(true);

    mocks.pathname = "/account/orders/ORD-100";
    rerender(<AccountNav />);
    expect(screen.getByRole("link", { name: "Orders" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Profile" })).not.toHaveAttribute("aria-current");

    mocks.pathname = "/account";
    rerender(<AccountNav />);
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page");
  });
});

describe("MarketSelector", () => {
  it("renders region context in full mode and updates the selected country", () => {
    const { container, rerender } = render(<MarketSelector labelClassName="region-label" />);
    expect(screen.getByText("Shopping region · prices in USD")).toHaveClass("region-label");
    const select = screen.getByRole("combobox", { name: /currently Canada/ });
    expect(select).toHaveValue("CA");
    fireEvent.change(select, { target: { value: "US" } });
    expect(mocks.market.setCountryCode).toHaveBeenCalledWith("US");

    rerender(<MarketSelector compact className="compact-market" />);
    expect(screen.queryByText("Shopping region · prices in USD")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /Prices in USD/ })).toBeInTheDocument();
    expect(container.querySelector(".compact-market")).toBeInTheDocument();
  });
});
