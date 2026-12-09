import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminShell } from "@/components/admin/AdminShell";

const mocks = vi.hoisted(() => ({
  pathname: "/admin/orders",
  session: { status: "loading" as string, user: null as null | { role: string; email: string } },
  push: vi.fn(),
  logout: vi.fn(),
  stats: vi.fn(),
  eventName: "contact-messages-updated",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("next/link", () => ({
  default: ({ href, onClick, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    />
  ),
}));
vi.mock("@/lib/session", () => ({
  sessionStore: {
    useSession: () => mocks.session,
    logout: mocks.logout,
  },
}));
vi.mock("@/lib/api/admin", () => ({
  CONTACT_MESSAGES_UPDATED_EVENT: mocks.eventName,
  getContactMessageStats: mocks.stats,
}));

beforeEach(() => {
  mocks.pathname = "/admin/orders";
  mocks.session = { status: "loading", user: null };
  mocks.stats.mockReset().mockResolvedValue({ newMessages: 0 });
  mocks.push.mockReset();
  mocks.logout.mockReset().mockResolvedValue(undefined);
});

describe("AdminShell", () => {
  it("renders public admin pages without redirecting", () => {
    mocks.pathname = "/admin/login";
    mocks.session = { status: "unauthenticated", user: null };
    render(<AdminShell><p>Login page</p></AdminShell>);
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("shows loading and redirects unauthenticated or non-admin sessions", async () => {
    const { rerender } = render(<AdminShell><p>Orders</p></AdminShell>);
    expect(screen.getByText("Verifying access...")).toBeInTheDocument();

    mocks.session = { status: "unauthenticated", user: null };
    rerender(<AdminShell><p>Orders</p></AdminShell>);
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/admin/login?next=%2Fadmin%2Forders"));

    mocks.session = { status: "authenticated", user: { role: "CUSTOMER", email: "shopper@example.com" } };
    mocks.push.mockClear();
    rerender(<AdminShell><p>Orders</p></AdminShell>);
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/admin/login?next=%2Fadmin%2Forders"));
    expect(screen.getByText("Verifying access...")).toBeInTheDocument();
  });

  it("loads message counts, manages the mobile menu, and signs out", async () => {
    mocks.session = { status: "authenticated", user: { role: "owner", email: "owner@example.com" } };
    mocks.pathname = "/admin/diamonds/42";
    mocks.stats.mockResolvedValue({ newMessages: 125 });
    const { container } = render(<AdminShell><p>Inventory details</p></AdminShell>);
    expect(await screen.findByLabelText("125 new contact messages")).toHaveTextContent("99+");
    expect(screen.getByRole("link", { name: "Inventory" })).toHaveClass("bg-ink");
    expect(screen.getByText("owner@example.com")).toBeInTheDocument();

    fireEvent.click(container.querySelector("main header button")!);
    expect(container.querySelector(".fixed.inset-0.z-40")).toBeInTheDocument();
    fireEvent.click(container.querySelector(".fixed.inset-0.z-40")!);
    expect(container.querySelector(".fixed.inset-0.z-40")).not.toBeInTheDocument();

    fireEvent.click(container.querySelector("main header button")!);
    fireEvent.click(screen.getByRole("link", { name: "Orders" }));
    expect(container.querySelector(".fixed.inset-0.z-40")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(mocks.logout).toHaveBeenCalled());
    expect(mocks.push).toHaveBeenCalledWith("/admin/login");
    expect(mocks.stats).toHaveBeenCalled();
  });

  it("cleans up count listeners and clears a failed count request", async () => {
    mocks.session = { status: "authenticated", user: { role: "ADMIN", email: "admin@example.com" } };
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.stats.mockRejectedValue(new Error("offline"));
    const { unmount } = render(<AdminShell><p>Admin content</p></AdminShell>);
    await waitFor(() => expect(consoleError).toHaveBeenCalledWith(
      "Could not load the new contact message count.",
      expect.any(Error),
    ));
    window.dispatchEvent(new Event(mocks.eventName));
    await waitFor(() => expect(mocks.stats).toHaveBeenCalledTimes(2));
    unmount();
    window.dispatchEvent(new Event(mocks.eventName));
    expect(mocks.stats).toHaveBeenCalledTimes(2);
    consoleError.mockRestore();
  });
});
