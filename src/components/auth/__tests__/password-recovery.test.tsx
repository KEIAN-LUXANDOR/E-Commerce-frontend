import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { ApiError } from "@/lib/api/client";

const mocks = vi.hoisted(() => ({
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  push: vi.fn(),
  showToast: vi.fn(),
  token: "reset-token",
}));

vi.mock("@/lib/api/auth", () => ({
  forgotPassword: mocks.forgotPassword,
  resetPassword: mocks.resetPassword,
}));
vi.mock("@/lib/stores", () => ({ showToast: mocks.showToast }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => ({ get: () => mocks.token }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.token = "reset-token";
  mocks.forgotPassword.mockResolvedValue({ message: "sent" });
  mocks.resetPassword.mockResolvedValue({ message: "reset" });
});

describe("ForgotPasswordForm", () => {
  it("disables empty submissions and confirms a trimmed email without revealing account status", async () => {
    render(<ForgotPasswordForm />);
    const submit = screen.getByRole("button", { name: "Send Reset Instructions" });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "  RIYA@EXAMPLE.COM  " } });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    await waitFor(() => expect(mocks.forgotPassword).toHaveBeenCalledWith("RIYA@EXAMPLE.COM"));
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByText("RIYA@EXAMPLE.COM")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Return to Sign In" })).toHaveAttribute("href", "/login");
  });

  it("shows service and unexpected errors while keeping the form available", async () => {
    mocks.forgotPassword.mockRejectedValueOnce(new ApiError({
      status: 503,
      detail: "Email service unavailable",
    }));
    render(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "riya@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Instructions" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Email service unavailable");

    mocks.forgotPassword.mockRejectedValueOnce("unknown");
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Instructions" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("An unexpected error occurred.");
  });
});

describe("ResetPasswordForm", () => {
  it("submits the token and password, shows success feedback, and navigates to sign-in", async () => {
    render(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "new-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));

    await waitFor(() => expect(mocks.resetPassword).toHaveBeenCalledWith("reset-token", "new-password"));
    expect(mocks.showToast).toHaveBeenCalledWith("Password reset successfully", { tone: "success" });
    expect(mocks.push).toHaveBeenCalledWith("/login");
  });

  it("shows API detail and generic reset errors", async () => {
    mocks.resetPassword.mockRejectedValueOnce(new ApiError({
      status: 400,
      detail: "This reset link has expired.",
    }));
    render(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "password-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    expect(await screen.findByText("This reset link has expired.")).toBeInTheDocument();

    mocks.resetPassword.mockRejectedValueOnce(new Error("network error"));
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    expect(await screen.findByText("Failed to reset password")).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
