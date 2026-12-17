import { afterEach, describe, expect, it, vi } from "vitest";
import { clearCsrfToken, getCsrfToken } from "./client";
import { getApplication, getSeller, listSellers, registerSeller, loginSeller, decideSeller } from "./sellers";
import { allowedDecisions } from "@/lib/types/seller";

const account = { email: "seller@example.test", password: "test-pass" };
const registration = { ...account, businessName: "Test", fullName: "Test User", phone: "+919999999999", country: "IN" };

describe("Seller API", () => {
  afterEach(() => {
    clearCsrfToken();
    vi.unstubAllGlobals();
  });

  it("registers and signs in with cookies and without a CSRF preflight", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ status: "PENDING" }, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ status: "APPROVED" }));
    vi.stubGlobal("fetch", fetch);
    expect((await registerSeller(registration)).status).toBe("PENDING");
    expect((await loginSeller(account)).status).toBe("APPROVED");
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [i, path] of ["register", "login"].entries()) {
      const [url, options] = fetch.mock.calls[i];
      expect(url).toBe("/api/seller/" + path);
      expect(options).toMatchObject({ method: "POST", credentials: "include" });
      expect(JSON.parse(options.body)).toEqual(i === 0 ? registration : account);
      expect(options.headers.has("X-CSRF-TOKEN")).toBe(false);
    }
  });

  it("discards the old CSRF token after login and protects all three decisions", async () => {
    let count = 0;
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith("/csrf")) return Response.json({ token: String(++count) });
      if (url.includes("/admin/")) {
        expect(new Headers(init.headers).get("X-CSRF-TOKEN")).toBe("2");
        expect(init.credentials).toBe("include");
        expect(JSON.parse(String(init.body))).toEqual(url.endsWith("approve") ? {} : { note: "Reason" });
      }
      return Response.json({});
    });
    vi.stubGlobal("fetch", fetch);
    await getCsrfToken();
    await loginSeller(account);
    for (const choice of ["approve", "reject", "suspend"] as const) {
      await decideSeller("abc", choice, choice === "approve" ? "" : " Reason ");
      expect(fetch.mock.lastCall?.[0]).toBe("/api/admin/sellers/abc/" + choice);
    }
    expect(count).toBe(2);
  });

  it("prevents missing reasons and oversized notes", () => {
    for (const action of ["reject", "suspend"] as const)
      expect(() => decideSeller("id", action, "  ")).toThrow(/reason/);
    expect(() => decideSeller("id", "approve", "x".repeat(501))).toThrow(/500/);
  });

  it("loads private data uncached and encodes search terms", async () => {
    const fetch = vi.fn(async () => Response.json({}));
    vi.stubGlobal("fetch", fetch);
    await getSeller();
    await getApplication("abc");
    await listSellers({ q: " A&B ", page: 1, status: "PENDING" });
    await listSellers({ q: "", page: 0, status: "" });
    ["/api/seller/me", "/api/admin/sellers/abc", "/api/admin/sellers?page=1&size=20&status=PENDING&q=A%26B",
      "/api/admin/sellers?page=0&size=20"].forEach((url, i) => {
      expect(fetch).toHaveBeenNthCalledWith(i + 1, url, expect.objectContaining({ cache: "no-store", credentials: "include" }));
    });
  });

  it.each(["NOT_A_SELLER", "SELLER_PENDING", "SELLER_REJECTED", "SELLER_SUSPENDED"])("preserves %s and its detail", async code => {
    vi.stubGlobal("fetch", async () => Response.json({ code, detail: "Reason" }, { status: 403 }));
    await expect(loginSeller(account)).rejects.toMatchObject({ status: 403, code, detail: "Reason" });
  });

  it("maps server validation to the right input", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ errors: [{ field: "phone", message: "Invalid" }] }, { status: 400 }));
    await expect(registerSeller(registration)).rejects.toMatchObject({ fieldErrors: { phone: "Invalid" } });
  });

  it("restricts actions by status and verification", () => {
    expect(allowedDecisions({ status: "PENDING", emailVerified: false })).toEqual(["reject"]);
    expect(allowedDecisions({ status: "PENDING", emailVerified: true })).toEqual(["approve", "reject"]);
    expect(allowedDecisions({ status: "APPROVED", emailVerified: true })).toEqual(["suspend"]);
    for (const status of ["SUSPENDED", "REJECTED"] as const) {
      expect(allowedDecisions({ status, emailVerified: true })).toEqual(["approve"]);
      expect(allowedDecisions({ status, emailVerified: false })).toEqual([]);
    }
  });
});
