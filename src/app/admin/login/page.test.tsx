import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminLoginPage from "@/app/admin/login/page";
import { ApiError } from "@/lib/api/client";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  setAuthenticated: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));
vi.mock("@/lib/api/auth", () => ({ login: mocks.login }));
vi.mock("@/lib/session", () => ({
  sessionStore: { logout: mocks.logout, setAuthenticated: mocks.setAuthenticated },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AdminLoginPage", () => {
  it("authenticates admins and owners, then routes to the admin dashboard", async () => {
    const user = { id: "u-1", email: "owner@example.com", role: "owner" };
    mocks.login.mockResolvedValue(user);
    render(<AdminLoginPage />);
    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "owner@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => expect(mocks.setAuthenticated).toHaveBeenCalledWith(user));
    expect(mocks.login).toHaveBeenCalledWith({ email: "owner@example.com", password: "secret" });
    expect(mocks.push).toHaveBeenCalledWith("/admin");
    expect(mocks.refresh).toHaveBeenCalled();
    expect(mocks.logout).not.toHaveBeenCalled();
  });

  it("logs out non-admin customers and displays API and generic errors", async () => {
    mocks.login.mockResolvedValueOnce({ id: "u-2", email: "shopper@example.com", role: "CUSTOMER" })
      .mockRejectedValueOnce(new ApiError({ status: 401, detail: "Credentials rejected" }))
      .mockRejectedValueOnce("unknown");
    render(<AdminLoginPage />);
    const email = screen.getByLabelText("Email Address");
    const password = screen.getByLabelText("Password");
    fireEvent.change(email, { target: { value: "shopper@example.com" } });
    fireEvent.change(password, { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText(/This account is a Customer account/)).toBeInTheDocument();
    expect(mocks.logout).toHaveBeenCalled();
    expect(mocks.setAuthenticated).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Credentials rejected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("An unexpected error occurred.")).toBeInTheDocument();
  });
});
