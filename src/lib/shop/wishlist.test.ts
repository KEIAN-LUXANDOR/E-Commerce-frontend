import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: { status: "unauthenticated" as string },
  apiFetch: vi.fn(),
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
vi.mock("@/lib/api/client", () => ({ apiFetch: mocks.apiFetch, ApiError: mocks.ApiError }));
vi.mock("@/lib/stores", () => ({ showToast: mocks.showToast }));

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

describe("wishlist store", () => {
  it("adds, toggles, removes, and caps guest wishlist entries", async () => {
    const wishlist = await import("@/lib/shop/wishlist");

    await wishlist.addWishlistProduct("stone-1");
    await wishlist.toggleWishlist("stone-2");
    expect(wishlist.wishlistStore.getIds()).toEqual(["stone-2", "stone-1"]);
    expect(wishlist.wishlistStore.has("stone-1")).toBe(true);

    await wishlist.toggleWishlist("stone-1");
    await wishlist.removeWishlistProduct("stone-2");
    expect(wishlist.wishlistStore.getIds()).toEqual([]);
    expect(mocks.showToast).toHaveBeenLastCalledWith("Removed from your wishlist");

    for (let index = 0; index < 101; index++) {
      await wishlist.toggleWishlist(`stone-${index}`);
    }
    expect(wishlist.wishlistStore.getIds()).toHaveLength(100);
    expect(wishlist.wishlistStore.getIds()[0]).toBe("stone-100");
  });

  it("loads authenticated ids and adds or removes server entries", async () => {
    mocks.session.status = "authenticated";
    mocks.apiFetch
      .mockResolvedValueOnce(["stone-1"])
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(["stone-1", "stone-2"])
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(["stone-2"]);
    const wishlist = await import("@/lib/shop/wishlist");

    await expect(wishlist.fetchServerWishlistIds()).resolves.toEqual(["stone-1"]);
    expect(wishlist.wishlistStore.has("stone-1")).toBe(true);

    await wishlist.addWishlistProduct("stone-2");
    expect(mocks.apiFetch).toHaveBeenNthCalledWith(2, "/account/wishlist/stone-2", { method: "PUT" });
    expect(wishlist.wishlistStore.getIds()).toEqual(["stone-1", "stone-2"]);

    await wishlist.toggleWishlist("stone-1");
    expect(mocks.apiFetch).toHaveBeenNthCalledWith(4, "/account/wishlist/stone-1", { method: "DELETE" });
    expect(wishlist.wishlistStore.getIds()).toEqual(["stone-2"]);
  });

  it("keeps local state on request failure and shows API or fallback errors", async () => {
    mocks.session.status = "authenticated";
    mocks.apiFetch
      .mockRejectedValueOnce(new mocks.ApiError("Wishlist unavailable"))
      .mockRejectedValueOnce(new Error("network down"))
      .mockRejectedValueOnce(new Error("fetch failed"));
    const wishlist = await import("@/lib/shop/wishlist");

    await wishlist.toggleWishlist("stone-1", "add");
    await wishlist.toggleWishlist("stone-2", "remove");
    await expect(wishlist.fetchServerWishlistIds()).resolves.toEqual([]);

    expect(mocks.showToast).toHaveBeenNthCalledWith(1, "Wishlist unavailable", { tone: "error" });
    expect(mocks.showToast).toHaveBeenNthCalledWith(2, "Could not update wishlist", { tone: "error" });
    expect(wishlist.wishlistStore.getIds()).toEqual([]);
  });

  it("updates subscribed hooks and exposes the convenience hook API", async () => {
    const wishlist = await import("@/lib/shop/wishlist");
    const { result } = renderHook(() => wishlist.useWishlist());

    await act(async () => {
      await wishlist.toggleWishlist("stone-1", "add");
    });

    expect(result.current.ids).toEqual(["stone-1"]);
    expect(result.current.has("stone-1")).toBe(true);
    expect(result.current.has("missing")).toBe(false);
  });
});
