import { Children, Suspense, isValidElement, type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VerifyEmailPage from "@/app/(auth)/verify-email/page";
import { ApiError } from "@/lib/api/client";

const mocks = vi.hoisted(() => ({ verifyEmail: vi.fn() }));

vi.mock("@/lib/api/auth", () => ({ verifyEmail: mocks.verifyEmail }));

async function renderVerification(searchParams: Promise<{ token?: string | string[] }>) {
  const page = VerifyEmailPage({ searchParams } as PageProps<"/verify-email">);
  if (!isValidElement<{ children: ReactNode }>(page)) {
    throw new Error("Expected verification content inside Suspense.");
  }
  const suspense = Children.toArray(page.props.children).find(
    (child) => isValidElement(child) && child.type === Suspense,
  );
  if (!isValidElement<{ children: ReactNode }>(suspense)) {
    throw new Error("Expected verification content inside Suspense.");
  }
  const content = suspense.props.children;
  if (!isValidElement<Record<string, unknown>>(content) || typeof content.type !== "function") {
    throw new Error("Expected an async verification content component.");
  }
  const renderContent = content.type as (props: Record<string, unknown>) => Promise<ReactNode>;
  return render(await renderContent(content.props));
}

beforeEach(() => vi.clearAllMocks());

describe("VerifyEmailPage", () => {
  it("handles missing tokens and verifies the first token from repeated parameters", async () => {
    const missing = await renderVerification(Promise.resolve({}));
    expect(screen.getByRole("alert")).toHaveTextContent("verification link is incomplete or missing");
    expect(mocks.verifyEmail).not.toHaveBeenCalled();

    missing.unmount();
    mocks.verifyEmail.mockResolvedValueOnce({ message: "Your email is verified." });
    await renderVerification(Promise.resolve({ token: ["token-first", "token-second"] }));
    expect(mocks.verifyEmail).toHaveBeenCalledWith("token-first");
    expect(screen.getByRole("status")).toHaveTextContent("Email Successfully Verified");
    expect(screen.getByText("Client Account Authentication Confirmed")).toBeInTheDocument();
  });

  it("shows API verification errors and rethrows unexpected failures", async () => {
    mocks.verifyEmail.mockRejectedValueOnce(new ApiError({ status: 400, detail: "This link has expired." }));
    const expired = await renderVerification(Promise.resolve({ token: "expired" }));
    expect(screen.getByRole("alert")).toHaveTextContent("This link has expired.");

    expired.unmount();
    mocks.verifyEmail.mockRejectedValueOnce(new Error("network failure"));
    await expect(renderVerification(Promise.resolve({ token: "token" }))).rejects.toThrow("network failure");
  });
});
