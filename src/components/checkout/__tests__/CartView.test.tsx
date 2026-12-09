import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CartView } from "@/components/checkout/CartView";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  cart: { items: [] as { variantId: string; pricePaise: number | null; available: boolean }[], itemCount: 0, subtotalPaise: 0, hasUnavailableItems: false },
  countryCode: "IN",
  sessionStatus: "guest",
  getProducts: vi.fn(),
  removeFromCart: vi.fn(),
  fetchServerCart: vi.fn(),
}));

vi.mock("@/lib/shop/cart", () => ({
  useCart: () => mocks.cart,
  removeFromCart: mocks.removeFromCart,
  fetchServerCart: mocks.fetchServerCart,
}));
vi.mock("@/lib/api/products", () => ({ getProducts: mocks.getProducts }));
vi.mock("@/lib/session", () => ({
  sessionStore: { useSession: () => ({ status: mocks.sessionStatus }) },
}));
vi.mock("@/components/market/MarketProvider", () => ({
  useMarket: () => ({ countryCode: mocks.countryCode }),
}));
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <span role="img" aria-label={alt} data-src={src} />,
}));
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const catalogProduct: Product = {
  id: "product-1",
  slug: "oval-diamond",
  name: "Oval Diamond",
  description: null,
  diamond: null,
  images: [{ url: "/oval.jpg", altText: "Oval diamond" }],
  variants: [{
    id: "variant-1",
    sku: "OVAL-1",
    name: "One carat",
    pricePaise: 125000,
    mrpPaise: null,
    inStock: true,
  }],
};

beforeEach(() => {
  mocks.cart = { items: [], itemCount: 0, subtotalPaise: 0, hasUnavailableItems: false };
  mocks.countryCode = "IN";
  mocks.sessionStatus = "guest";
  vi.clearAllMocks();
  mocks.getProducts.mockResolvedValue({ items: [catalogProduct] });
  mocks.removeFromCart.mockResolvedValue(undefined);
  mocks.fetchServerCart.mockResolvedValue(undefined);
});

describe("CartView", () => {
  it("shows a clear empty-cart state and a link back to shopping", () => {
    render(<CartView />);
    expect(screen.getByRole("heading", { name: "Your cart is empty" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore Certified Diamonds" })).toHaveAttribute("href", "/diamonds");
    expect(mocks.getProducts).not.toHaveBeenCalled();
  });

  it("loads catalog details, shows international/unavailable messaging, and removes authenticated items", async () => {
    mocks.countryCode = "US";
    mocks.sessionStatus = "authenticated";
    mocks.cart = {
      items: [{ variantId: "variant-1", pricePaise: null, available: false }],
      itemCount: 1,
      subtotalPaise: 0,
      hasUnavailableItems: true,
    };
    render(<CartView />);

    expect(await screen.findByRole("link", { name: "Oval Diamond" })).toHaveAttribute("href", "/diamond/oval-diamond");
    expect(screen.getByRole("img", { name: "Oval Diamond" })).toHaveAttribute("data-src", "/oval.jpg");
    expect(screen.getByText("Currently Unavailable")).toBeInTheDocument();
    expect(screen.getByText("International delivery")).toBeInTheDocument();
    expect(screen.getByText("Quote required")).toBeInTheDocument();
    expect(screen.getByText("Some items in your cart are currently unavailable. Please remove them to proceed with checkout.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Proceed to Checkout" })).toHaveAttribute("href", "/checkout");
    expect(screen.getByRole("button", { name: "Proceed to Checkout" })).toBeDisabled();
    expect(mocks.getProducts).toHaveBeenCalledWith("?size=40");

    fireEvent.click(screen.getByRole("button", { name: "Remove item from cart" }));
    await waitFor(() => expect(mocks.removeFromCart).toHaveBeenCalledWith("variant-1"));
    expect(mocks.fetchServerCart).toHaveBeenCalledTimes(1);
  });

  it("uses item-level prices and compact layout without checkout action", async () => {
    mocks.countryCode = "IN";
    mocks.cart = {
      items: [{ variantId: "variant-1", pricePaise: 99000, available: true }],
      itemCount: 1,
      subtotalPaise: 99000,
      hasUnavailableItems: false,
    };
    render(<CartView compact />);

    expect(await screen.findByText("Delivery within India")).toBeInTheDocument();
    expect(screen.getByText("Complimentary")).toBeInTheDocument();
    expect(screen.getByText("Total Amount")).toBeInTheDocument();
    expect(screen.getAllByText("$990")).toHaveLength(3);
    expect(screen.queryByRole("link", { name: "Proceed to Checkout" })).not.toBeInTheDocument();
  });
});
