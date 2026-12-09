import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  cart: { items: [] as { variantId: string }[] },
  addToCart: vi.fn(),
  open: vi.fn(),
}));

vi.mock("@/lib/shop/cart", () => ({
  useCart: () => mocks.cart,
  addToCart: mocks.addToCart,
}));
vi.mock("@/lib/stores", () => ({
  miniCartOpenStore: { open: mocks.open },
}));

const product: Product = {
  id: "p-1",
  slug: "round-diamond",
  name: "Round Diamond",
  description: null,
  diamond: null,
  images: [],
  variants: [{
    id: "v-1",
    sku: "KL-001",
    name: "Round",
    pricePaise: 100000,
    mrpPaise: null,
    inStock: true,
  }],
};

beforeEach(() => {
  mocks.cart = { items: [] };
  mocks.addToCart.mockReset().mockResolvedValue(undefined);
  mocks.open.mockReset();
});

describe("AddToCartButton", () => {
  it("disables unavailable products and opens the cart for an existing item", async () => {
    const unavailable = { ...product, variants: [{ ...product.variants[0], inStock: false }] };
    const { rerender } = render(<AddToCartButton product={{ ...product, variants: [] }} />);
    expect(screen.getByRole("button", { name: "Product currently unavailable" })).toBeDisabled();

    rerender(<AddToCartButton product={unavailable} />);
    expect(screen.getByRole("button", { name: "Product currently unavailable" })).toBeDisabled();
    expect(mocks.addToCart).not.toHaveBeenCalled();

    mocks.cart = { items: [{ variantId: "v-1" }] };
    rerender(<AddToCartButton product={product} />);
    fireEvent.click(screen.getByRole("button", { name: "Open cart" }));
    await waitFor(() => expect(mocks.open).toHaveBeenCalledOnce());
    expect(mocks.addToCart).not.toHaveBeenCalled();
  });

  it("adds available products, shows pending state, and supports compact controls", async () => {
    let finishAdd!: () => void;
    mocks.addToCart.mockImplementation(() => new Promise<void>((resolve) => { finishAdd = resolve; }));
    const { rerender } = render(<AddToCartButton product={product} />);
    const button = screen.getByRole("button", { name: "Add to cart" });
    fireEvent.click(button);
    await waitFor(() => expect(button).toBeDisabled());
    expect(screen.getByText("Adding...")).toBeInTheDocument();
    expect(mocks.addToCart).toHaveBeenCalledWith(product);
    finishAdd();
    await waitFor(() => expect(button).not.toBeDisabled());
    expect(mocks.open).toHaveBeenCalledOnce();

    mocks.cart = { items: [{ variantId: "v-1" }] };
    rerender(<AddToCartButton product={product} compact />);
    expect(screen.getByRole("button", { name: "In your cart" })).toBeInTheDocument();
    rerender(<AddToCartButton product={product} />);
    expect(screen.getByRole("button", { name: "Open cart" })).toHaveTextContent("In Your Cart");
  });
});
