import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const apiFetch = vi.hoisted(() => vi.fn(async (
  path: string,
  options?: { method?: string; body?: unknown; cache?: string; allow404?: boolean },
) => ({ path, options })));

vi.mock("@/lib/api/client", () => ({ apiFetch }));

describe("admin API contracts", () => {
  beforeEach(() => {
    vi.resetModules();
    apiFetch.mockClear();
  });

  afterEach(() => {
    vi.resetModules();
  });

  it("uses dashboard, product filters, encoded product ids, and product mutations", async () => {
    const admin = await import("@/lib/api/admin");
    const body = { name: "Diamond" } as never;

    await admin.getAdminSummary();
    await admin.listAdminProducts({ q: "oval diamond", status: "ACTIVE", page: 2, size: 10 });
    await admin.listAdminProducts({ q: "", page: 0 });
    await admin.getAdminProduct("stone/id");
    await admin.createAdminProduct(body);
    await admin.updateAdminProduct("stone/id", body);
    await admin.setAdminProductStatus("stone/id", "ARCHIVED");
    await admin.deleteAdminProduct("stone/id");
    await admin.uploadAdminImage("stone/id", new File(["image"], "stone.png"), "Main image");
    await admin.deleteAdminImage("stone/id", "image/id");
    await admin.reorderAdminImages("stone/id", ["image-2", "image-1"]);
    await admin.importProductsCsv(new File(["sku,name"], "stones.csv"), true);

    expect(apiFetch.mock.calls.map(([path]) => path)).toEqual([
      "/admin/summary",
      "/admin/products?q=oval+diamond&status=ACTIVE&page=2&size=10",
      "/admin/products?page=0",
      "/admin/products/stone%2Fid",
      "/admin/products",
      "/admin/products/stone%2Fid",
      "/admin/products/stone%2Fid/status",
      "/admin/products/stone%2Fid",
      "/admin/products/stone%2Fid/images",
      "/admin/products/stone%2Fid/images/image%2Fid",
      "/admin/products/stone%2Fid/images/order",
      "/admin/products/import?dryRun=true",
    ]);
    expect(apiFetch.mock.calls[0][1]).toEqual({ cache: "no-store" });
    expect(apiFetch.mock.calls[3][1]).toEqual({ allow404: true, cache: "no-store" });
    expect(apiFetch.mock.calls[4][1]).toEqual({ method: "POST", body });
    expect(apiFetch.mock.calls[5][1]).toEqual({ method: "PUT", body });
    expect(apiFetch.mock.calls[6][1]).toEqual({ method: "PUT", body: { status: "ARCHIVED" } });
    expect(apiFetch.mock.calls[7][1]).toEqual({ method: "DELETE" });

    const imageForm = apiFetch.mock.calls[8][1]?.body as FormData;
    expect(imageForm.get("altText")).toBe("Main image");
    expect((imageForm.get("file") as File).name).toBe("stone.png");
    expect(apiFetch.mock.calls[9][1]).toEqual({ method: "DELETE" });
    expect(apiFetch.mock.calls[10][1]).toEqual({
      method: "PUT",
      body: { imageIds: ["image-2", "image-1"] },
    });
    expect((apiFetch.mock.calls[11][1]?.body as FormData).get("file")).toBeInstanceOf(File);
  });

  it("uses order, shipping, packing, customer, and return contracts", async () => {
    const admin = await import("@/lib/api/admin");
    const shipping = { carrier: "Courier", trackingNumber: "TRACK-1" } as never;

    await admin.listAdminOrders({ status: "PAID", q: "KL 1", page: 1, size: 5 });
    await admin.getAdminOrder("KL/100");
    await admin.shipAdminOrder("KL/100", shipping);
    await admin.markAdminOrderDelivered("KL/100");
    await admin.cancelAdminOrder("KL/100", "Customer request");
    await admin.addAdminOrderNote("KL/100", "Call before delivery");
    await admin.getPackingList();
    await admin.listAdminCustomers({ q: "Riya", page: 0, size: 10 });
    await admin.getAdminCustomer("customer/id");
    await admin.listAdminReturns({ status: "REQUESTED", page: 1, size: 10 });
    await admin.getAdminReturn("return/id");
    await admin.actOnAdminReturn("return/id", "refund", { refundPaise: 2500, note: "Approved" });

    expect(apiFetch.mock.calls.map(([path]) => path)).toEqual([
      "/admin/orders?status=PAID&q=KL+1&page=1&size=5",
      "/admin/orders/KL%2F100",
      "/admin/orders/KL%2F100/ship",
      "/admin/orders/KL%2F100/deliver",
      "/admin/orders/KL%2F100/cancel",
      "/admin/orders/KL%2F100/notes",
      "/admin/packing",
      "/admin/customers?q=Riya&page=0&size=10",
      "/admin/customers/customer%2Fid",
      "/admin/returns?status=REQUESTED&page=1&size=10",
      "/admin/returns/return%2Fid",
      "/admin/returns/return%2Fid/refund",
    ]);
    expect(apiFetch.mock.calls[1][1]).toMatchObject({ allow404: true, cache: "no-store" });
    expect(apiFetch.mock.calls[2][1]).toEqual({ method: "POST", body: shipping });
    expect(apiFetch.mock.calls[3][1]).toEqual({ method: "POST" });
    expect(apiFetch.mock.calls[4][1]).toEqual({ method: "POST", body: { reason: "Customer request" } });
    expect(apiFetch.mock.calls[5][1]).toEqual({ method: "POST", body: { text: "Call before delivery" } });
    expect(apiFetch.mock.calls[6][1]).toEqual({ cache: "no-store" });
    expect(apiFetch.mock.calls[9][1]).toEqual({ cache: "no-store" });
    expect(apiFetch.mock.calls[11][1]).toEqual({
      method: "POST",
      body: { refundPaise: 2500, note: "Approved" },
    });
  });

  it("uses coupon, enquiry, and contact-message contracts", async () => {
    const admin = await import("@/lib/api/admin");
    const coupon = { code: "WELCOME", discountPercent: 10 } as never;

    await admin.listCoupons();
    await admin.createCoupon(coupon);
    await admin.updateCoupon("coupon/id", coupon);
    await admin.deleteCoupon("coupon/id");
    await admin.listEnquiries({ status: "NEW", type: "VIEWING", page: 0, size: 10 });
    await admin.setEnquiryStatus("enquiry/id", "DONE");
    await admin.getContactMessageStats();
    await admin.listContactMessages({ status: "NEW" });
    await admin.getContactMessage("message/id");
    await admin.markContactMessageHandled("message/id");

    expect(apiFetch.mock.calls.map(([path]) => path)).toEqual([
      "/admin/coupons",
      "/admin/coupons",
      "/admin/coupons/coupon%2Fid",
      "/admin/coupons/coupon%2Fid",
      "/admin/enquiries?status=NEW&type=VIEWING&page=0&size=10",
      "/admin/enquiries/enquiry%2Fid/status",
      "/admin/contact-messages/stats",
      "/admin/contact-messages?status=NEW&page=0&size=20",
      "/admin/contact-messages/message%2Fid",
      "/admin/contact-messages/message%2Fid/handled",
    ]);
    expect(apiFetch.mock.calls[1][1]).toEqual({ method: "POST", body: coupon });
    expect(apiFetch.mock.calls[2][1]).toEqual({ method: "PUT", body: coupon });
    expect(apiFetch.mock.calls[3][1]).toEqual({ method: "DELETE" });
    expect(apiFetch.mock.calls[5][1]).toEqual({ method: "PUT", body: { status: "DONE" } });
    expect(apiFetch.mock.calls[7][1]).toEqual({ cache: "no-store" });
    expect(apiFetch.mock.calls[8][1]).toEqual({ cache: "no-store" });
    expect(apiFetch.mock.calls[9][1]).toEqual({ method: "PUT" });
  });
});
