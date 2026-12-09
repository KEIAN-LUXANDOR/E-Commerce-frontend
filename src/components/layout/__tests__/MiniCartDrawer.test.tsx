import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MiniCartDrawer } from "@/components/layout/MiniCartDrawer";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  open: false,
  cart: { items: [] as { variantId: string; product?: Product; pricePaise?: number | null }[], itemCount: 0, subtotalPaise: 0 },
  close: vi.fn(),
  removeFromCart: vi.fn(),
  getProducts: vi.fn(),
}));

vi.mock("@/lib/shop/cart", () => ({
  useCart: () => mocks.cart,
  removeFromCart: mocks.removeFromCart,
}));
vi.mock("@/lib/api/products", () => ({ getProducts: mocks.getProducts }));
vi.mock("@/lib/stores", () => ({
  miniCartOpenStore: { useValue: () => mocks.open, close: mocks.close },
}));
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <span role="img" aria-label={alt} data-src={src} />,
}));

const product: Product = {
  id: "product-1",
  slug: "oval-diamond",
  name: "Oval Diamond",
  description: null,
  diamond: null,
  images: [{ url: "/oval.webp", altText: "Oval diamond" }],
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
  mocks.open = false;
  mocks.cart = { items: [], itemCount: 0, subtotalPaise: 0 };
  vi.clearAllMocks();
  mocks.getProducts.mockResolvedValue({ items: [product] });
});

describe("MiniCartDrawer", () => {
  it("stays hidden until opened and closes the empty-cart drawer", () => {
    const { rerender } = render(<MiniCartDrawer />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    mocks.open = true;
    rerender(<MiniCartDrawer />);
    expect(screen.getByRole("dialog", { name: "Shopping cart" })).toBeInTheDocument();
    expect(screen.getByText("Your cart is empty")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close cart drawer" }));
    expect(mocks.close).toHaveBeenCalled();
  });

  it("hydrates a guest item, calculates its subtotal, and supports remove and checkout actions", async () => {
    mocks.open = true;
    mocks.cart = {
      items: [{ variantId: "variant-1", pricePaise: null }],
      itemCount: 1,
      subtotalPaise: 0,
    };
    render(<MiniCartDrawer />);

    expect(await screen.findByRole("img", { name: "Oval Diamond" })).toHaveAttribute("data-src", "/oval.webp");
    expect(screen.getByRole("link", { name: "Oval Diamond" })).toHaveAttribute("href", "/diamond/oval-diamond");
    expect(screen.getByText("Subtotal").parentElement).toHaveTextContent("$1,250");
    expect(mocks.getProducts).toHaveBeenCalledWith("?size=40");

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(mocks.removeFromCart).toHaveBeenCalledWith("variant-1");
    fireEvent.click(screen.getByRole("link", { name: "Proceed to Checkout" }));
    expect(mocks.close).toHaveBeenCalled();
  });

  it("renders fallback product details and handles catalog failures without hiding cart items", async () => {
    mocks.open = true;
    mocks.cart = {
      items: [{ variantId: "unknown-variant" }],
      itemCount: 1,
      subtotalPaise: 0,
    };
    mocks.getProducts.mockRejectedValueOnce(new Error("offline"));
    render(<MiniCartDrawer />);
    expect(await screen.findByRole("link", { name: "Solitaire Stone" })).toHaveAttribute("href", "/diamonds");
    expect(screen.getByRole("img", { name: "Certified Diamond" })).toHaveAttribute(
      "data-src",
      "/images/sample/round.svg",
    );
    expect(screen.getByText("Certified Solitaire")).toBeInTheDocument();
  });
});
