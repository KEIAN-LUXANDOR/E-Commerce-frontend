import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminClientDetail } from "@/components/admin/AdminClientDetail";
import { Dashboard } from "@/components/admin/Dashboard";
import type { AdminCustomer, AdminOrderSummary, AdminSummary } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  useAdminQuery: vi.fn(),
  getAdminCustomer: vi.fn(),
  summaryState: {} as Record<string, unknown>,
  recentState: {} as Record<string, unknown>,
  clientState: {} as Record<string, unknown>,
}));

vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title, description, back, action }: { title: string; description?: string; back?: { href: string; label: string }; action?: React.ReactNode }) => (
    <header><h1>{title}</h1><p>{description}</p>{back && <a href={back.href}>{back.label}</a>}{action}</header>
  ),
  AdminTable: ({ children }: { children: React.ReactNode }) => <table>{children}</table>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <p role="status">Loading</p>,
  NotConnected: ({ feature }: { feature: string }) => <p>Disabled: {feature}</p>,
  Panel: ({ title, children }: { title: string; children: React.ReactNode }) => <section><h2>{title}</h2>{children}</section>,
  StatCard: ({ label, value }: { label: string; value: string }) => <p>{label}: {value}</p>,
  useAdminQuery: mocks.useAdminQuery,
}));
vi.mock("@/lib/api/admin", () => ({
  getAdminCustomer: mocks.getAdminCustomer,
  getAdminSummary: vi.fn(),
  listAdminOrders: vi.fn(),
}));

const customer: AdminCustomer = {
  id: "client-1",
  fullName: "Mira Stone",
  email: "mira@example.com",
  phone: null,
  emailVerified: false,
  createdAt: "2026-01-01T10:00:00Z",
  orderCount: 0,
  totalSpentPaise: 0,
  addresses: [],
  orders: [],
};
const recentOrder: AdminOrderSummary = {
  orderNumber: "ORD-100",
  status: "PAID",
  customerName: "Mira Stone",
  customerEmail: "mira@example.com",
  itemCount: 1,
  totalPaise: 125000,
  createdAt: "2026-01-01T10:00:00Z",
  paidAt: null,
};
const summary: AdminSummary = {
  ordersToShip: 2,
  awaitingPayment: 1,
  paidToday: { count: 1, totalPaise: 100000 },
  last30Days: { count: 8, totalPaise: 800000 },
  activeDiamonds: 5,
  soldLast30Days: 3,
  openReturns: 1,
  newEnquiries: 4,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.summaryState = { data: summary, loading: false, off: false };
  mocks.recentState = { data: { items: [], page: 0, totalPages: 0 }, loading: false, off: false };
  mocks.clientState = { data: customer, loading: false, off: false };
  mocks.useAdminQuery.mockImplementation((feature: string) => {
    if (feature === "adminCustomers") return mocks.clientState;
    if (feature === "adminDashboard") return mocks.summaryState;
    return mocks.recentState;
  });
});

describe("AdminClientDetail", () => {
  it("renders query states and customer records with optional contact and history", () => {
    const { rerender } = render(<AdminClientDetail clientId="client-1" />);
    expect(screen.getByText("Mira Stone")).toBeInTheDocument();
    expect(screen.getByText("Not provided")).toBeInTheDocument();
    expect(screen.getByText("Not verified")).toBeInTheDocument();
    expect(screen.getByText("No saved addresses.")).toBeInTheDocument();
    expect(screen.getByText("No orders yet.")).toBeInTheDocument();

    mocks.clientState = { loading: true };
    rerender(<AdminClientDetail clientId="client-1" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    mocks.clientState = { off: true };
    rerender(<AdminClientDetail clientId="client-1" />);
    expect(screen.getByText("Disabled: adminCustomers")).toBeInTheDocument();
    mocks.clientState = { error: "Customer service offline" };
    rerender(<AdminClientDetail clientId="client-1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Customer service offline");
    mocks.clientState = { data: null };
    rerender(<AdminClientDetail clientId="client-1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Customer not found.");
  });

  it("renders verified contact details, addresses, and order links", () => {
    mocks.clientState = {
      data: {
        ...customer,
        phone: "+14165550100",
        emailVerified: true,
        orderCount: 1,
        totalSpentPaise: 125000,
        addresses: [{
          fullName: "Mira Stone",
          phone: "+14165550100",
          line1: "10 King Street",
          line2: "Unit 4",
          landmark: null,
          city: "Toronto",
          state: "Ontario",
          pincode: "M5V3A8",
        }],
        orders: [recentOrder],
      },
      loading: false,
      off: false,
    };
    render(<AdminClientDetail clientId="client-1" />);
    expect(screen.getByRole("link", { name: "+14165550100" })).toHaveAttribute("href", "tel:+14165550100");
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText(/Unit 4/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ORD-100" })).toHaveAttribute("href", "/admin/orders/ORD-100");
  });
});

describe("Dashboard", () => {
  it("renders summary metrics, recent orders, and empty/loading/disabled/error states", () => {
    mocks.recentState = { data: { items: [recentOrder], page: 0, totalPages: 1 }, loading: false, off: false };
    const { rerender } = render(<Dashboard />);
    expect(screen.getByText("To pack and ship: 2")).toBeInTheDocument();
    expect(screen.getByText("Last 30 days: $8,000")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ORD-100" })).toBeInTheDocument();

    mocks.recentState = { data: { items: [], page: 0, totalPages: 0 }, loading: true, off: false };
    mocks.summaryState = { loading: true, off: true, error: "Summary offline" };
    rerender(<Dashboard />);
    expect(screen.getByText("No orders yet.")).toBeInTheDocument();
    expect(screen.getAllByRole("status")).toHaveLength(2);
    expect(screen.getByText("Disabled: adminDashboard")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Summary offline");

    mocks.recentState = { data: undefined, loading: false, off: true, error: "Orders offline" };
    rerender(<Dashboard />);
    expect(screen.getByText("Disabled: adminOrders")).toBeInTheDocument();
    expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([
      "Summary offline",
      "Orders offline",
    ]);
  });
});
