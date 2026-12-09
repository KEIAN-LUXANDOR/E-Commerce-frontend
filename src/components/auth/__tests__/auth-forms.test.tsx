import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  resendVerification: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  setAuthenticated: vi.fn(),
  ApiError: class MockApiError extends Error {
    status: number;
    detail: string;
    code?: string;
    errors?: { field: string; message: string }[];

    constructor(data: { status: number; detail?: string; code?: string; errors?: { field: string; message: string }[] }) {
      super(data.detail);
      this.status = data.status;
      this.detail = data.detail ?? "";
      this.code = data.code;
      this.errors = data.errors;
    }
  },
}));

vi.mock("@/lib/api/auth", () => ({
  login: mocks.login,
  register: mocks.register,
  resendVerification: mocks.resendVerification,
}));
vi.mock("@/lib/api/client", () => ({ ApiError: mocks.ApiError }));
vi.mock("@/lib/session", () => ({
  sessionStore: { setAuthenticated: mocks.setAuthenticated },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: {
    children: import("react").ReactNode;
    href: string;
    [key: string]: unknown;
  }) => <a href={href} {...props}>{children}</a>,
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/login");
  mocks.login.mockResolvedValue({
    id: "customer-1",
    email: "riya@example.com",
    fullName: "Riya Shah",
    phone: null,
    role: "CUSTOMER",
    emailVerified: true,
    createdAt: "2026-01-01T00:00:00Z",
  });
  mocks.register.mockResolvedValue(undefined);
  mocks.resendVerification.mockResolvedValue({ message: "sent" });
});

afterEach(() => {
  vi.resetModules();
});

describe("LoginForm", () => {
  it("validates credentials, toggles password visibility, and clears field errors on edit", async () => {
    const { LoginForm } = await import("@/components/auth/LoginForm");
    render(<LoginForm />);

    fireEvent.submit(screen.getByRole("button", { name: "Sign In" }).closest("form")!);
    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(mocks.login).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "bad@" } });
    expect(screen.queryByText("Enter your email address.")).not.toBeInTheDocument();

    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("normalizes credentials, sets the session, and safely navigates after login", async () => {
    window.history.replaceState({}, "", "/login?next=%2Faccount%2Forders");
    const { LoginForm } = await import("@/components/auth/LoginForm");
    render(<LoginForm />);

    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: " Riya@Example.com " } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secure-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/account/orders"));
    expect(mocks.login).toHaveBeenCalledWith({ email: "riya@example.com", password: "secure-password" });
    expect(mocks.setAuthenticated).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("shows unverified-email and field-specific API errors", async () => {
    const { LoginForm } = await import("@/components/auth/LoginForm");
    mocks.login.mockRejectedValueOnce(new mocks.ApiError({
      status: 403,
      code: "EMAIL_NOT_VERIFIED",
      detail: "Not verified",
    }));
    const view = render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "riya@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please verify your email address");

    mocks.login.mockRejectedValueOnce(new mocks.ApiError({
      status: 400,
      detail: "Invalid fields",
      errors: [{ field: "email", message: "Email is blocked." }],
    }));
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Email is blocked.")).toBeInTheDocument();
    view.unmount();
  });

  it("shows ordinary login and resend failures, and sends a normalized resend address", async () => {
    const { LoginForm } = await import("@/components/auth/LoginForm");
    mocks.login.mockRejectedValueOnce(new Error("Service offline"));
    const view = render(<LoginForm />);

    fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: " Riya@Example.com " } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Service offline");

    fireEvent.click(screen.getByRole("button", { name: "Resend verification email" }));
    expect(await screen.findByRole("status")).toHaveTextContent("a new email has been sent");
    expect(mocks.resendVerification).toHaveBeenCalledWith("riya@example.com");

    mocks.resendVerification.mockRejectedValueOnce(new Error("Mail unavailable"));
    fireEvent.click(screen.getByRole("button", { name: "Resend verification email" }));
    expect(await screen.findByText("Mail unavailable")).toBeInTheDocument();
    view.unmount();
  });
});

describe("RegisterForm", () => {
  it("shows validation errors and submits normalized registration data", async () => {
    const { RegisterForm } = await import("@/components/auth/RegisterForm");
    render(<RegisterForm />);

    fireEvent.submit(screen.getByRole("button", { name: "Create Account" }).closest("form")!);
    expect(await screen.findByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter your email address.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Full Name *"), { target: { value: " Riya Shah " } });
    fireEvent.change(screen.getByLabelText("Email Address *"), { target: { value: " RIYA@EXAMPLE.COM " } });
    fireEvent.change(screen.getByLabelText("Phone country"), { target: { value: "IN" } });
    fireEvent.change(screen.getByLabelText("Mobile Number (Optional)"), { target: { value: "9876543210" } });
    fireEvent.change(screen.getByLabelText("Password *"), { target: { value: "long-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(mocks.register).toHaveBeenCalledWith({
      fullName: "Riya Shah",
      email: "riya@example.com",
      password: "long-password",
      phone: "+919876543210",
    });
  });

  it("renders API field/general errors and supports verification resend", async () => {
    const { RegisterForm } = await import("@/components/auth/RegisterForm");
    mocks.register.mockRejectedValueOnce(new mocks.ApiError({
      status: 400,
      detail: "Invalid fields",
      errors: [{ field: "email", message: "Email already registered." }],
    }));
    const view = render(<RegisterForm />);
    fireEvent.change(screen.getByLabelText("Full Name *"), { target: { value: "Riya Shah" } });
    fireEvent.change(screen.getByLabelText("Email Address *"), { target: { value: "riya@example.com" } });
    fireEvent.change(screen.getByLabelText("Password *"), { target: { value: "long-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByText("Email already registered.")).toBeInTheDocument();

    mocks.register.mockRejectedValueOnce(new Error("Registration offline"));
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByText("Registration offline")).toBeInTheDocument();

    mocks.register.mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resend verification email" }));
    expect(await screen.findByRole("status")).toHaveTextContent("a new email has been sent");
    view.unmount();
  });
});
