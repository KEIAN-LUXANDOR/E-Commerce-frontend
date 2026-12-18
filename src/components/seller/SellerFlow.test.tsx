import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SellersPage from "@/app/(admin)/admin/sellers/page";
import SellerProfile from "@/app/[locale]/seller/page";
import { clearCsrfToken } from "@/lib/api/client";
import { decideSeller, listSellers, loginSeller } from "@/lib/api/sellers";
import { allowedDecisions } from "@/lib/types/seller";
import messages from "@/messages/en.json";
import { ResendVerification } from "@/components/auth/ResendVerification";
import { SellerForm } from "./SellerForm";

const { session, router } = vi.hoisted(() => ({
  session: { useSession: vi.fn(), clear: vi.fn() },
  router: { replace: vi.fn() },
}));
vi.mock("@/lib/session", () => ({ sessionStore: session }));
vi.mock("@/i18n/navigation", () => ({ Link: "a", useRouter: () => router }));

const request = vi.fn<typeof fetch>();
const seller = {
  id: "42", businessName: "Sample Gems", email: "seller@example.org",
  emailVerified: false, status: "PENDING", appliedAt: "2026-12-18T00:00:00Z",
};
const reply = (data: unknown, status = 200) => Response.json(data, { status });
const page = () => reply({ items: [seller], page: 0, totalPages: 1, totalItems: 1, size: 20 });
function show(ui: React.ReactNode) {
  return render(<NextIntlClientProvider locale="en" messages={messages}>{ui}</NextIntlClientProvider>);
}

beforeEach(() => {
  clearCsrfToken();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("scrollTo", vi.fn());
  session.useSession.mockReturnValue({ status: "unauthenticated", user: null });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("Seller applications", () => {
  it("registers once and lets the applicant request a new verification link", async () => {
    request.mockResolvedValueOnce(reply(seller, 201));
    const { container } = show(<SellerForm register />);
    const fields = { fullName: "A Seller", businessName: seller.businessName, email: seller.email,
      phone: "+44 7400 123456" };
    expect(container.querySelector('[name="password"]')).toBeNull();
    expect(container.querySelector('[name="country"]')).toBeNull();
    for (const [name, value] of Object.entries(fields)) {
      fireEvent.change(container.querySelector('[name="' + name + '"]')!, { target: { value } });
    }
    fireEvent.submit(container.querySelector("form")!);
    expect(await screen.findByRole("status")).toHaveTextContent("verification link");
    expect(request).toHaveBeenCalledTimes(1);
    request.mockResolvedValueOnce(reply({}, 202));
    const resend = screen.getByRole("button", { name: "Resend verification email" });
    fireEvent.click(resend);
    expect(await screen.findByText(messages.Customer.Auth.resendSent)).toBeVisible();
    expect(resend).toBeDisabled();
    expect(request).toHaveBeenLastCalledWith("/api/auth/resend-verification", expect.objectContaining({
      method: "POST", body: JSON.stringify({ email: seller.email }), credentials: "include",
    }));
    expect(request).toHaveBeenCalledWith("/api/seller/register", expect.objectContaining({
      method: "POST", credentials: "include",
    }));
    const body = JSON.parse(String(request.mock.calls[0][1]?.body));
    expect(body).toEqual({ ...fields, country: "GB", password: expect.any(String) });
    expect(body.password).toMatch(/^[a-f0-9]{64}$/);
    expect(screen.getByText(messages.Seller.passwordSetupAfterApproval)).toBeVisible();
  });

  it("offers another attempt when a new verification link cannot be requested", async () => {
    request.mockResolvedValueOnce(reply({ detail: "Try later" }, 429));
    show(<ResendVerification />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "SELLER@example.org" } });
    fireEvent.click(screen.getByRole("button"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try later");
    expect(screen.getByRole("button")).toBeEnabled();
    expect(request.mock.calls[0][1]?.body).toBe(JSON.stringify({ email: seller.email }));
  });

  it("keeps approval unavailable until the admin refreshes a verified application", async () => {
    session.useSession.mockReturnValue({ user: { role: "ADMIN" } });
    request.mockResolvedValueOnce(page()).mockResolvedValueOnce(reply(seller))
      .mockImplementation(async url => String(url).endsWith("/42") ? reply({ ...seller, emailVerified: true }) : page());
    render(<SellersPage />);
    fireEvent.click(await screen.findByText("Review"));
    expect(await screen.findByText("Reject")).toBeVisible();
    expect(screen.queryByText("Approve")).toBeNull();
    fireEvent.click(screen.getByText("Refresh verification status"));
    expect(await screen.findByText("Approve")).toBeVisible();
  });

  it.each([
    ["SELLER_PENDING", "under review"],
    ["SELLER_REJECTED", "Your application was not approved. Invalid documents"],
    ["SELLER_SUSPENDED", "suspended"],
    ["NOT_A_SELLER", "not a seller account"],
  ])("explains %s", async (code, expected) => {
    request.mockResolvedValueOnce(reply({ code, detail: "Your seller application was not approved. Reason: Invalid documents" }, 403));
    const { container } = show(<SellerForm />);
    fireEvent.submit(container.querySelector("form")!);
    expect(await screen.findByRole("alert")).toHaveTextContent(expected);
  });

  it("accepts an approved and verified login", async () => {
    const approved = { ...seller, emailVerified: true, status: "APPROVED" };
    request.mockResolvedValueOnce(reply(approved));
    await expect(loginSeller({ email: seller.email, password: "test-only-123" })).resolves.toEqual(approved);
    expect(request).toHaveBeenCalledWith("/api/seller/login", expect.objectContaining({ credentials: "include", method: "POST" }));
  });

  it("restricts admin controls and data to admins", () => {
    session.useSession.mockReturnValue({ user: { role: "SELLER" } });
    render(<SellersPage />);
    expect(screen.getByText(/Only administrators/)).toBeVisible();
    expect(request).not.toHaveBeenCalled();
  });

  it("offers only valid transitions and requires reasons for rejection and suspension", () => {
    expect(allowedDecisions({ status: "PENDING", emailVerified: false })).toEqual(["reject"]);
    expect(allowedDecisions({ status: "PENDING", emailVerified: true })).toEqual(["approve", "reject"]);
    expect(allowedDecisions({ status: "APPROVED", emailVerified: true })).toEqual(["suspend"]);
    expect(allowedDecisions({ status: "REJECTED", emailVerified: true })).toEqual(["approve"]);
    expect(allowedDecisions({ status: "SUSPENDED", emailVerified: true })).toEqual(["approve"]);
    for (const action of ["reject", "suspend"] as const) {
      expect(() => decideSeller("42", action, "  ")).toThrow(/reason/);
    }
    expect(request).not.toHaveBeenCalled();
  });

  it("passes the status, search and page to the admin API", async () => {
    request.mockResolvedValueOnce(page());
    await listSellers({ status: "PENDING", page: 2, q: " Gems " });
    expect(request.mock.calls[0][0]).toBe("/api/admin/sellers?page=2&size=20&status=PENDING&q=Gems");
  });

  it.each([200, 409])("handles an approval response of %i without faking success", async status => {
    session.useSession.mockReturnValue({ user: { role: "ADMIN" } });
    request.mockResolvedValueOnce(page()).mockResolvedValueOnce(reply({ ...seller, emailVerified: true }))
      .mockResolvedValueOnce(reply({ token: "test-csrf" }))
      .mockResolvedValueOnce(status === 200 ? reply({ ...seller, emailVerified: true, status: "APPROVED" })
        : reply({ detail: "The seller has not verified their email address yet." }, 409))
      .mockImplementation(async url => String(url).endsWith("/42") ? reply(seller) : page());
    render(<SellersPage />);
    fireEvent.click(await screen.findByText("Review"));
    fireEvent.click(await screen.findByText("Approve"));
    fireEvent.click(screen.getByText("Confirm approve"));
    if (status === 200) expect(await screen.findByText("Sample Gems · APPROVED")).toBeVisible();
    else {
      expect(await screen.findByRole("alert")).toHaveTextContent("has not verified");
      expect(screen.queryByText("Sample Gems · APPROVED")).toBeNull();
    }
    const [url, options] = request.mock.calls[3];
    expect(url).toBe("/api/admin/sellers/42/approve");
    expect(options).toMatchObject({ method: "POST", credentials: "include", body: "{}" });
    expect(new Headers(options?.headers).get("X-CSRF-TOKEN")).toBe("test-csrf");
  });

  it.each([[401, "expired"], [403, "suspended"]] as const)("clears a stale profile on %i", async (status, reason) => {
    request.mockResolvedValueOnce(reply({ ...seller, emailVerified: true, status: "APPROVED" }))
      .mockResolvedValueOnce(reply(status === 401 ? {} : { code: "SELLER_SUSPENDED" }, status));
    show(<SellerProfile />);
    expect(await screen.findByText(seller.businessName)).toBeVisible();
    fireEvent.focus(window);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/seller/login?reason=" + reason));
    expect(session.clear).toHaveBeenCalled();
    expect(screen.queryByText(seller.businessName)).toBeNull();
  });
});

