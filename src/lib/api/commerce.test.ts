import { beforeEach, expect, test, vi } from "vitest";
import { isAdminRole } from "../types/auth";
import { apiFetch } from "./client";
import { getAdminOrderStats } from "./admin";
import { cartStore, updateCoupon } from "../shop/cart";

vi.mock("./client", () => ({ apiFetch: vi.fn(), ApiError: Error }));
const session = vi.hoisted(() => ({ user: { id: "one" } }));
vi.mock("../session", () => ({
  sessionStore: { get: () => session },
  hasShopSession: () => true,
}));

beforeEach(() => vi.resetAllMocks());

test("the server determines the cart total after applying and removing a coupon", async () => {
  vi.mocked(apiFetch).mockResolvedValueOnce({ totalPaise: 0 }).mockResolvedValueOnce({ totalPaise: 123 });
  await updateCoupon(" SAVE ");
  expect(apiFetch).toHaveBeenCalledWith("/account/cart/coupon", { method: "POST", body: { code: "SAVE" } });
  expect(cartStore.get()?.totalPaise).toBe(0);
  await updateCoupon(null);
  expect(apiFetch).toHaveBeenLastCalledWith("/account/cart/coupon", { method: "DELETE" });
  expect(cartStore.get()?.totalPaise).toBe(123);
});

test("admin order counters come from the stats endpoint", async () => {
  const stats = { ordersByStatus: { PAID: 12 }, paymentsToRefund: 2 };
  vi.mocked(apiFetch).mockResolvedValueOnce(stats);
  expect(await getAdminOrderStats()).toEqual(stats);
  expect(apiFetch).toHaveBeenCalledWith("/admin/orders/stats", { cache: "no-store" });
});

test("a late coupon response cannot populate another account's cart", async () => {
  vi.mocked(apiFetch).mockResolvedValueOnce({ totalPaise: 82 });
  const pending = updateCoupon("SAVE");
  session.user.id = "two";
  try {
    expect(await pending).toBeNull();
    expect(cartStore.get()).toBeNull();
  } finally {
    session.user.id = "one";
  }
});

test("only backend administrators have admin access", () => {
  expect(isAdminRole("ADMIN")).toBe(true);
  for (const role of ["CUSTOMER", "SELLER", "OWNER", null]) {
    expect(isAdminRole(role)).toBe(false);
  }
});
