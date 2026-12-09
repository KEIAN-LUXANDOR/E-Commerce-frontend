import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileEditor } from "@/components/account/ProfileEditor";
import { ApiError } from "@/lib/api/client";
import type { User } from "@/lib/types/auth";

const mocks = vi.hoisted(() => ({
  session: { status: "authenticated", user: null as User | null },
  updateProfile: vi.fn(),
  resendVerification: vi.fn(),
  setAuthenticated: vi.fn(),
  logout: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  sessionStore: {
    useSession: () => mocks.session,
    setAuthenticated: mocks.setAuthenticated,
    logout: mocks.logout,
  },
}));
vi.mock("@/lib/api/profile", () => ({ updateProfile: mocks.updateProfile }));
vi.mock("@/lib/api/auth", () => ({ resendVerification: mocks.resendVerification }));
vi.mock("@/lib/stores", () => ({ showToast: mocks.showToast }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const user: User = {
  id: "customer-1",
  email: "riya@example.com",
  fullName: "Riya Shah",
  phone: null,
  role: "CUSTOMER",
  emailVerified: false,
  createdAt: "2026-01-01T00:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.status = "authenticated";
  mocks.session.user = user;
  mocks.updateProfile.mockResolvedValue({ ...user, fullName: "Riya Shah" });
  mocks.resendVerification.mockResolvedValue({ message: "sent" });
  mocks.logout.mockResolvedValue(undefined);
});

describe("ProfileEditor", () => {
  it("renders loading and signed-out states with an account sign-in link", () => {
    mocks.session.status = "loading";
    const loading = render(<ProfileEditor />);
    expect(screen.getByText("Loading your profile...")).toBeInTheDocument();
    loading.unmount();

    mocks.session.status = "unauthenticated";
    mocks.session.user = null;
    render(<ProfileEditor />);
    expect(screen.getByRole("heading", { name: "Your account awaits" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign In to Your Account" })).toHaveAttribute(
      "href",
      "/login?next=%2Faccount",
    );
  });

  it("saves trimmed profile data, updates the session, refreshes, and supports logout", async () => {
    render(<ProfileEditor />);
    expect(screen.getByRole("heading", { name: "Riya Shah" })).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: "  Riya Shah Patel  " } });
    fireEvent.change(screen.getByLabelText(/Mobile number/), { target: { value: "  " } });
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    fireEvent.submit(screen.getByLabelText(/Full name/).closest("form")!);

    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledWith({
      fullName: "Riya Shah Patel",
      phone: null,
    }));
    expect(mocks.setAuthenticated).toHaveBeenCalledWith({ ...user, fullName: "Riya Shah" });
    expect(mocks.showToast).toHaveBeenCalledWith("Profile updated successfully", { tone: "success" });
    expect(mocks.refresh).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(mocks.logout).toHaveBeenCalledTimes(1));
    expect(mocks.push).toHaveBeenCalledWith("/login");
  });

  it("shows update errors and supports successful and failed verification resends", async () => {
    render(<ProfileEditor />);
    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: "New name" } });

    mocks.updateProfile.mockRejectedValueOnce(new ApiError({ status: 400, detail: "Name is invalid." }));
    fireEvent.submit(screen.getByLabelText(/Full name/).closest("form")!);
    expect(await screen.findByRole("alert")).toHaveTextContent("Name is invalid.");

    mocks.updateProfile.mockRejectedValueOnce(new Error("Profile service unavailable"));
    fireEvent.submit(screen.getByLabelText(/Full name/).closest("form")!);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Profile service unavailable"));

    fireEvent.click(screen.getByRole("button", { name: "Resend Verification Email" }));
    await waitFor(() => expect(mocks.resendVerification).toHaveBeenCalledWith("riya@example.com"));
    expect(mocks.showToast).toHaveBeenCalledWith("Verification link sent to your email", { tone: "success" });

    mocks.resendVerification.mockRejectedValueOnce(new ApiError({ status: 503, detail: "Mail service unavailable." }));
    fireEvent.click(screen.getByRole("button", { name: "Resend Verification Email" }));
    await waitFor(() => expect(mocks.showToast).toHaveBeenCalledWith("Mail service unavailable.", { tone: "error" }));

    mocks.resendVerification.mockRejectedValueOnce(new Error("network error"));
    fireEvent.click(screen.getByRole("button", { name: "Resend Verification Email" }));
    await waitFor(() => expect(mocks.showToast).toHaveBeenCalledWith("Could not resend verification email", { tone: "error" }));
  });

  it("shows verified account status and the optional-phone guidance", () => {
    mocks.session.user = { ...user, emailVerified: true, phone: "+14155550123" };
    render(<ProfileEditor />);

    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Your email verification is complete.")).toBeInTheDocument();
    expect(screen.getByText("A mobile number is saved to your profile.")).toBeInTheDocument();
    expect(screen.getByText("Added")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resend Verification Email" })).not.toBeInTheDocument();
  });
});
