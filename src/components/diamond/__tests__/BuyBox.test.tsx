import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BuyBox } from "@/components/diamond/BuyBox";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  market: {
    country: { name: "India" },
    countryCode: "IN",
    hydrated: false,
  },
}));

vi.mock("@/components/market/MarketProvider", () => ({ useMarket: () => mocks.market }));
vi.mock("@/components/product/AddToCartButton", () => ({
  AddToCartButton: () => <button type="button">Add diamond</button>,
}));
vi.mock("@/components/product/SaveButton", () => ({
  SaveButton: ({ productId }: { productId: string }) => <button type="button">Save {productId}</button>,
}));

const product: Product = {
  id: "diamond-1",
  slug: "round-diamond",
  name: "Certified Round Brilliant",
  description: null,
  diamond: {
    origin: "NATURAL",
    shape: "ROUND",
    carat: 1.25,
    color: "D",
    clarity: "VS1",
    cut: "EXCELLENT",
    polish: "EXCELLENT",
    symmetry: "VERY_GOOD",
    fluorescence: "NONE",
    lab: "GIA",
    quickShip: true,
    certificateNumber: "GIA-12345",
    verifyUrl: "https://gia.example/report",
  },
  images: [],
  variants: [{
    id: "variant-1",
    sku: "KL-001",
    name: "Round",
    pricePaise: 100000,
    mrpPaise: 125000,
    inStock: true,
  }],
};

beforeEach(() => {
  mocks.market = { country: { name: "India" }, countryCode: "IN", hydrated: false };
});

describe("BuyBox", () => {
  it("shows diamond pricing, market messaging, and opens its certificate", () => {
    const first = render(<BuyBox product={product} />);
    expect(screen.getByRole("heading", { name: "1.25 ct Round" })).toBeInTheDocument();
    expect(screen.getByText("Certified Round Brilliant")).toBeInTheDocument();
    expect(screen.getByText("$1,000")).toBeInTheDocument();
    expect(screen.getByText("$1,250")).toBeInTheDocument();
    expect(screen.getByText("Complimentary delivery across India")).toBeInTheDocument();
    expect(screen.getByText("1.25 ct")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View GIA Grading Report" }));
    expect(screen.getByRole("dialog", { name: "GIA-12345" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close certificate" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    first.unmount();
    mocks.market = { country: { name: "Canada" }, countryCode: "CA", hydrated: true };
    render(<BuyBox product={product} />);
    expect(screen.getByText("International delivery to Canada by request")).toBeInTheDocument();
  });

  it("handles ordinary products without diamond data or variants", () => {
    const ordinary = { ...product, name: "Oval diamond selection", diamond: null, variants: [] };
    render(<BuyBox product={ordinary} />);
    expect(screen.getByRole("heading", { name: "Oval diamond selection" })).toBeInTheDocument();
    expect(screen.getByText("Certified Loose Diamond")).toBeInTheDocument();
    expect(screen.getByText("Price on request")).toBeInTheDocument();
    expect(screen.getByText("Loose diamond")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /View .* Grading Report/ })).not.toBeInTheDocument();
  });
});
