import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WishlistView } from "@/components/catalog/WishlistView";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  ids: [] as string[],
  sessionStatus: "guest",
  toggle: vi.fn(),
  getWishlist: vi.fn(),
  fetchProducts: vi.fn(),
}));

vi.mock("@/lib/shop/wishlist", () => ({
  useWishlist: () => ({ ids: mocks.ids, toggle: mocks.toggle }),
}));
vi.mock("@/lib/api/wishlist", () => ({ getWishlist: mocks.getWishlist }));
vi.mock("@/lib/api/products-browser", () => ({ fetchProducts: mocks.fetchProducts }));
vi.mock("@/lib/session", () => ({
  sessionStore: { useSession: () => ({ status: mocks.sessionStatus }) },
}));

const product: Product = {
  id: "product-1",
  slug: "oval-diamond",
  name: "Oval Diamond",
  description: null,
  diamond: null,
  images: [],
  variants: [],
};

function page(items: Product[], totalPages = 1) {
  return { items, page: 0, size: 50, totalItems: items.length, totalPages };
}

beforeEach(() => {
  mocks.ids = [];
  mocks.sessionStatus = "guest";
  vi.clearAllMocks();
  mocks.getWishlist.mockResolvedValue([]);
  mocks.fetchProducts.mockResolvedValue(page([product]));
});

describe("WishlistView", () => {
  it("shows the empty state and loads guest selections across catalog pages", async () => {
    const empty = render(<WishlistView />);
    expect(screen.getByText("Your wishlist is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore Diamonds" })).toHaveAttribute("href", "/diamonds");
    empty.unmount();

    mocks.ids = ["product-1", "gone"];
    mocks.fetchProducts
      .mockResolvedValueOnce(page([product], 2))
      .mockResolvedValueOnce(page([], 2));
    render(<WishlistView />);

    expect(await screen.findByRole("link", { name: "Oval Diamond" })).toHaveAttribute("href", "/diamond/oval-diamond");
    expect(screen.getByText("Diamond no longer available")).toBeInTheDocument();
    expect(mocks.fetchProducts).toHaveBeenNthCalledWith(1, { page: 0, size: 50 });
    expect(mocks.fetchProducts).toHaveBeenNthCalledWith(2, { page: 1, size: 50 });

    fireEvent.click(screen.getAllByRole("button", { name: "Remove item" })[0]);
    expect(mocks.toggle).toHaveBeenCalledWith("product-1", "remove");
  });

  it("waits for session hydration and loads authenticated wishlist products", async () => {
    mocks.ids = ["product-1"];
    mocks.sessionStatus = "loading";
    const { rerender } = render(<WishlistView />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading saved diamonds");
    expect(mocks.fetchProducts).not.toHaveBeenCalled();

    mocks.sessionStatus = "authenticated";
    mocks.getWishlist.mockResolvedValueOnce([{ product }]);
    rerender(<WishlistView />);
    expect(await screen.findByRole("link", { name: "Oval Diamond" })).toBeInTheDocument();
    expect(mocks.getWishlist).toHaveBeenCalledOnce();
    expect(mocks.fetchProducts).not.toHaveBeenCalled();
  });

  it("shows useful errors for failed guest and authenticated loads", async () => {
    mocks.ids = ["product-1"];
    mocks.fetchProducts.mockRejectedValueOnce(new Error("Catalog offline"));
    const guest = render(<WishlistView />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Catalog offline");
    guest.unmount();

    mocks.sessionStatus = "authenticated";
    mocks.getWishlist.mockRejectedValueOnce("unknown failure");
    render(<WishlistView />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load saved diamonds.");
  });
});
