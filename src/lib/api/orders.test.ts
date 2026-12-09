import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("orders api", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("translates order listing pages to UI summaries", async () => {
    vi.stubGlobal("window", {});
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        page: 0,
        size: 20,
        totalItems: 1,
        totalPages: 1,
        items: [
          {
            orderNumber: "KL100001",
            status: "PAID",
            createdAt: "2026-10-28T00:00:00.000Z",
            totalPaise: 18500000,
            items: [
              {
                productName: "1.00 ct Round Lab-grown Diamond",
                imageUrl: "/images/round.svg",
              },
            ],
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { listOrders } = await import("@/lib/api/orders");
    const result = await listOrders(0, 20);

    expect(result).toEqual({
      page: 0,
      size: 20,
      totalItems: 1,
      totalPages: 1,
      items: [
        {
          orderNumber: "KL100001",
          status: "PAID",
          createdAt: "2026-10-28T00:00:00.000Z",
          itemCount: 1,
          totalPaise: 18500000,
          firstItemName: "1.00 ct Round Lab-grown Diamond",
          firstItemImageUrl: "/images/round.svg",
        },
      ],
    });
  });

  it("uses default pagination and fallbacks for orders without item details", async () => {
    vi.stubGlobal("window", {});
    const fetchMock = vi.fn().mockResolvedValue(Response.json({
      page: 0,
      size: 20,
      totalItems: 2,
      totalPages: 1,
      items: [
        {
          orderNumber: "KL100004",
          status: "PAID",
          createdAt: "2026-10-28T00:00:00.000Z",
          totalPaise: 1000,
        },
        {
          orderNumber: "KL100005",
          status: "PAID",
          createdAt: "2026-10-28T00:00:00.000Z",
          totalPaise: 2000,
          items: [],
        },
      ],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const { listOrders } = await import("@/lib/api/orders");
    const result = await listOrders();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/account/orders?page=0&size=20",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
    expect(result.items.map(({ itemCount, firstItemName, firstItemImageUrl }) => ({
      itemCount,
      firstItemName,
      firstItemImageUrl,
    }))).toEqual([
      { itemCount: 0, firstItemName: "Diamond order", firstItemImageUrl: null },
      { itemCount: 0, firstItemName: "Diamond order", firstItemImageUrl: null },
    ]);
  });

  it("uses the supplied Razorpay create and verify contracts", async () => {
    vi.stubGlobal("window", {});
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ token: "csrf-test" }))
      .mockResolvedValueOnce(Response.json({
        keyId: "rzp_test_public",
        razorpayOrderId: "order_test",
        amountPaise: 18500000,
        currency: "INR",
        orderNumber: "KL100003",
        expiresAt: "2026-10-28T06:31:43Z",
        customerName: "Riya Shah",
        customerEmail: "riya@example.com",
        customerPhone: "+919876543210",
      }))
      .mockResolvedValueOnce(Response.json({ message: "verified" }));
    vi.stubGlobal("fetch", fetchMock);

    const { startPayment, confirmPayment } = await import("@/lib/api/orders");
    const session = await startPayment("KL100003");
    await confirmPayment("KL100003", {
      razorpayOrderId: "order_test",
      razorpayPaymentId: "pay_test",
      razorpaySignature: "signature_from_checkout",
    });

    expect(session).toMatchObject({
      keyId: "rzp_test_public",
      razorpayOrderId: "order_test",
      amountPaise: 18500000,
      currency: "INR",
      orderNumber: "KL100003",
    });
    expect(fetchMock.mock.calls[1][0]).toBe(
      "/api/account/orders/KL100003/payment",
    );
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: "POST",
      body: undefined,
      credentials: "include",
    });
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("X-CSRF-TOKEN")).toBe("csrf-test");
    expect(fetchMock.mock.calls[2][0]).toBe(
      "/api/account/orders/KL100003/payment/verify",
    );
    expect(fetchMock.mock.calls[2][1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({
        razorpayOrderId: "order_test",
        razorpayPaymentId: "pay_test",
        razorpaySignature: "signature_from_checkout",
      }),
      credentials: "include",
    });
    expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("X-CSRF-TOKEN")).toBe("csrf-test");
  });

  it("uses encoded order routes and CSRF-protected mutation contracts", async () => {
    vi.stubGlobal("window", {});
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      const url = String(input);
      if (url === "/api/auth/csrf") return Response.json({ token: "csrf-test" });
      if (url === "/api/orders/track") return Response.json({ status: "IN_TRANSIT" });
      return Response.json({ message: "ok" });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { cancelOrder, createOrder, getOrder, invoiceUrl, requestReturn, trackOrder } =
      await import("@/lib/api/orders");
    const orderNumber = "KL/100?";

    await getOrder(orderNumber);
    await cancelOrder(orderNumber);
    await createOrder("address/id");
    await requestReturn(orderNumber, { reason: "OTHER", details: " Damaged " });
    const tracking = await trackOrder({ orderNumber, email: "buyer@example.com" });

    expect(tracking).toEqual({ status: "IN_TRANSIT" });
    expect(invoiceUrl(orderNumber)).toBe("/api/account/orders/KL%2F100%3F/invoice");
    expect(fetchMock.mock.calls.map(([url, init]) => [String(url), init?.method ?? "GET"])).toEqual([
      ["/api/account/orders/KL%2F100%3F", "GET"],
      ["/api/auth/csrf", "GET"],
      ["/api/account/orders/KL%2F100%3F/cancel", "POST"],
      ["/api/account/orders", "POST"],
      ["/api/account/orders/KL%2F100%3F/return", "POST"],
      ["/api/orders/track", "POST"],
    ]);
    expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("X-CSRF-TOKEN")).toBe("csrf-test");
    expect(JSON.parse(String(fetchMock.mock.calls[3][1]?.body))).toEqual({ addressId: "address/id" });
    expect(JSON.parse(String(fetchMock.mock.calls[4][1]?.body))).toEqual({
      reason: "OTHER",
      details: " Damaged ",
    });
    expect(JSON.parse(String(fetchMock.mock.calls[5][1]?.body))).toEqual({
      orderNumber,
      email: "buyer@example.com",
    });
  });

  it("returns null for missing order and tracking records", async () => {
    vi.stubGlobal("window", {});
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      String(input) === "/api/auth/csrf"
        ? Response.json({ token: "csrf-test" })
        : new Response(null, { status: 404 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { getOrder, trackOrder } = await import("@/lib/api/orders");

    await expect(getOrder("KL404")).resolves.toBeNull();
    await expect(trackOrder({ orderNumber: "KL404", email: "buyer@example.com" })).resolves.toBeNull();
  });
});
