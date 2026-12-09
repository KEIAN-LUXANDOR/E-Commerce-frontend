import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("public support API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("window", {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("submits contact, enquiry, and newsletter requests with the correct CSRF behavior", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      return String(input) === "/api/auth/csrf"
        ? Response.json({ token: "csrf-test" })
        : Response.json({ message: "Received" });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { sendContactMessage, sendEnquiry, subscribeNewsletter } =
      await import("@/lib/api/support");

    await sendContactMessage({
      name: "Riya Shah",
      email: "riya@example.com",
      phone: "9876543210",
      subject: "Order question",
      orderNumber: "KL100001",
      message: "Please help",
      website: "",
    });
    await sendEnquiry({
      type: "VIEWING",
      fullName: "Riya Shah",
      email: "riya@example.com",
      phone: "9876543210",
      message: "Book a viewing",
    });
    await subscribeNewsletter("riya@example.com");

    expect(fetchMock.mock.calls.map(([url, init]) => [String(url), init?.method ?? "GET"])).toEqual([
      ["/api/contact", "POST"],
      ["/api/auth/csrf", "GET"],
      ["/api/enquiries", "POST"],
      ["/api/newsletter", "POST"],
    ]);
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("X-CSRF-TOKEN")).toBeNull();
    expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("X-CSRF-TOKEN")).toBe("csrf-test");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      name: "Riya Shah",
      orderNumber: "KL100001",
    });
    expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).toMatchObject({ type: "VIEWING" });
    expect(JSON.parse(String(fetchMock.mock.calls[3][1]?.body))).toEqual({ email: "riya@example.com" });
  });

  it("normalizes postal codes and country codes in the serviceability request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({
      pincode: "SW1A 1AA",
      countryCode: "GB",
      serviceable: true,
      city: "London",
      state: null,
      minDays: 2,
      maxDays: 4,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const { checkPincode } = await import("@/lib/api/support");

    await expect(checkPincode(" sw1a 1aa ", " gb ")).resolves.toMatchObject({
      pincode: "SW1A 1AA",
      serviceable: true,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/delivery/pincode/SW1A%201AA?countryCode=GB",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("uses the legacy pincode route only when the primary route is missing", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ detail: "No static resource" }, { status: 404 }))
      .mockResolvedValueOnce(Response.json({
        pincode: "90210",
        countryCode: "US",
        serviceable: false,
        city: null,
        state: null,
        minDays: null,
        maxDays: null,
      }));
    vi.stubGlobal("fetch", fetchMock);

    const { checkPincode } = await import("@/lib/api/support");

    await expect(checkPincode("90210", "US")).resolves.toMatchObject({ serviceable: false });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      "/api/delivery/pincode/90210?countryCode=US",
      "/api/pincodes/90210?countryCode=US",
    ]);
  });

  it("does not hide server failures behind the legacy pincode route", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ detail: "Service unavailable" }, { status: 503 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { checkPincode } = await import("@/lib/api/support");

    await expect(checkPincode("90210", "US")).rejects.toMatchObject({
      status: 503,
      message: "Service unavailable",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
