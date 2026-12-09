import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  session: { status: "unauthenticated" as string },
  apiFetch: vi.fn(),
  addCartItem: vi.fn(),
  showToast: vi.fn(),
  ApiError: class MockApiError extends Error {
    detail: string;

    constructor(detail: string) {
      super(detail);
      this.detail = detail;
    }
  },
}));

vi.mock("@/lib/session", () => ({
  sessionStore: {
    get: () => mocks.session,
    useSession: () => mocks.session,
  },
}));

vi.mock("@/lib/api/client", () => ({
  apiFetch: mocks.apiFetch,
  ApiError: mocks.ApiError,
}));

vi.mock("@/lib/api/cart", () => ({ addCartItem: mocks.addCartItem }));
vi.mock("@/lib/stores", () => ({ showToast: mocks.showToast }));

const product: Product = {
  id: "diamond-1",
  slug: "oval-diamond",
  name: "Oval diamond",
  description: null,
  diamond: null,
  images: [],
  variants: [{
    id: "variant-1",
    sku: "OVAL-1",
    name: "One diamond",
    pricePaise: 100_000,
    mrpPaise: null,
    inStock: true,
  }],
};

const serverCart = {
  items: [],
  itemCount: 0,
  subtotalPaise: 0,
  hasUnavailableItems: false,
};

async function loadCart() {
  return import("@/lib/shop/cart");
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  localStorage.clear();
  mocks.session.status = "unauthenticated";
});

afterEach(() => {
  vi.resetModules();
  localStorage.clear();
});

describe("cart store", () => {
  it("adds guest items once, caps the cart, and reports unavailable products", async () => {
    const cart = await loadCart();

    await cart.addToCart(product);
    await cart.addToCart(product);

    expect(JSON.parse(localStorage.getItem("kl_guest_cart_v1") ?? "[]")).toEqual(["variant-1"]);
    expect(mocks.showToast).toHaveBeenCalledWith("Added to cart");

    const fullCart = Array.from({ length: 20 }, (_, index) => `variant-${index + 2}`);
    localStorage.setItem("kl_guest_cart_v1", JSON.stringify(fullCart));
    vi.resetModules();
    const freshCart = await loadCart();

    await freshCart.addToCart(product);
    const stored = JSON.parse(localStorage.getItem("kl_guest_cart_v1") ?? "[]") as string[];
    expect(stored).toHaveLength(20);
    expect(stored[0]).toBe("variant-1");
    expect(stored).not.toContain("variant-21");

    await freshCart.addToCart({ ...product, variants: [] });
    expect(mocks.showToast).toHaveBeenLastCalledWith("Product is unavailable", { tone: "error" });
  });

  it("adds authenticated items, refreshes the server cart, and reports API failures", async () => {
    mocks.session.status = "authenticated";
    mocks.apiFetch
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(serverCart)
      .mockRejectedValueOnce(new mocks.ApiError("Cart is full"));

    const cart = await loadCart();
    await cart.addToCart(product);

    expect(mocks.apiFetch).toHaveBeenNthCalledWith(1, "/account/cart/items/variant-1", { method: "PUT" });
    expect(mocks.apiFetch).toHaveBeenNthCalledWith(2, "/account/cart");
    expect(mocks.showToast).toHaveBeenCalledWith("Added to cart");

    await cart.addToCart(product);
    expect(mocks.showToast).toHaveBeenLastCalledWith("Cart is full", { tone: "error" });
  });

  it("fetches server cart data and returns null when the request fails", async () => {
    mocks.apiFetch.mockResolvedValueOnce(serverCart).mockRejectedValueOnce(new Error("offline"));
    const cart = await loadCart();

    await expect(cart.fetchServerCart()).resolves.toEqual(serverCart);
    expect(cart.cartStore.get()).toEqual(serverCart);
    await expect(cart.fetchServerCart()).resolves.toBeNull();
  });

  it("removes guest items locally and refreshes the authenticated cart", async () => {
    localStorage.setItem("kl_guest_cart_v1", JSON.stringify(["variant-1", "variant-2"]));
    const cart = await loadCart();

    await cart.removeFromCart("variant-1");
    expect(JSON.parse(localStorage.getItem("kl_guest_cart_v1") ?? "[]")).toEqual(["variant-2"]);

    mocks.session.status = "authenticated";
    mocks.apiFetch.mockResolvedValueOnce(undefined).mockResolvedValueOnce(serverCart);
    await cart.removeFromCart("variant-2");

    expect(mocks.apiFetch).toHaveBeenNthCalledWith(1, "/account/cart/items/variant-2", { method: "DELETE" });
    expect(mocks.apiFetch).toHaveBeenNthCalledWith(2, "/account/cart");
  });

  it("reports authenticated removal failures without throwing", async () => {
    mocks.session.status = "authenticated";
    mocks.apiFetch.mockRejectedValueOnce(new Error("offline"));
    const cart = await loadCart();

    await expect(cart.removeFromCart("variant-1")).resolves.toBeUndefined();
    expect(mocks.showToast).toHaveBeenCalledWith("Could not remove item", { tone: "error" });
  });

  it("deduplicates unresolved guest ids and removes an item from both guest stores", async () => {
    localStorage.setItem("kl_guest_cart_v1", JSON.stringify(["variant-1", "variant-2"]));
    localStorage.setItem("kl_guest_cart_unresolved_v1", JSON.stringify(["variant-2", "variant-2"]));
    const cart = await loadCart();

    expect(cart.getUnresolvedGuestCartIds()).toEqual(["variant-2"]);
    cart.removeUnresolvedGuestCartItem("variant-2");

    expect(cart.getUnresolvedGuestCartIds()).toEqual([]);
    expect(JSON.parse(localStorage.getItem("kl_guest_cart_v1") ?? "[]")).toEqual(["variant-1"]);
  });

  it("keeps unresolved ids while signed out and migrates successful guest items", async () => {
    localStorage.setItem("kl_guest_cart_v1", JSON.stringify(["variant-1", "variant-2"]));
    localStorage.setItem("kl_guest_cart_unresolved_v1", JSON.stringify(["variant-2", "variant-3"]));
    const cart = await loadCart();

    await expect(cart.syncGuestCartToServer()).resolves.toEqual({
      migrated: 0,
      failed: 0,
      failedIds: ["variant-2", "variant-3"],
    });
    expect(mocks.addCartItem).not.toHaveBeenCalled();

    mocks.session.status = "authenticated";
    mocks.addCartItem
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("sold out"))
      .mockResolvedValueOnce(undefined);
    mocks.apiFetch.mockResolvedValueOnce(serverCart);

    await expect(cart.syncGuestCartToServer()).resolves.toEqual({
      migrated: 2,
      failed: 1,
      failedIds: ["variant-2"],
    });
    expect(mocks.addCartItem.mock.calls).toEqual([["variant-1"], ["variant-2"], ["variant-3"]]);
    expect(JSON.parse(localStorage.getItem("kl_guest_cart_v1") ?? "[]")).toEqual(["variant-2"]);
    expect(cart.getUnresolvedGuestCartIds()).toEqual(["variant-2"]);
    expect(mocks.apiFetch).toHaveBeenCalledWith("/account/cart");
  });

  it("returns stable guest snapshots and observes server cart updates", async () => {
    const cart = await loadCart();
    const guest = renderHook(() => cart.cartStore.useCart());

    expect(guest.result.current.itemCount).toBe(0);
    act(() => {
      localStorage.setItem("kl_guest_cart_v1", JSON.stringify(["variant-1"]));
      window.dispatchEvent(new StorageEvent("storage", { key: "kl_guest_cart_v1" }));
    });
    expect(guest.result.current.items).toEqual([{ variantId: "variant-1" }]);

    mocks.session.status = "authenticated";
    mocks.apiFetch.mockResolvedValueOnce({ ...serverCart, itemCount: 3 });
    await act(async () => {
      await cart.fetchServerCart();
    });
    expect(guest.result.current.itemCount).toBe(3);

    guest.unmount();
  });
});
