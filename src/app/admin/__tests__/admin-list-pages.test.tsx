import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminOrdersPage from "@/app/admin/orders/page";
import AdminReturnsPage from "@/app/admin/returns/page";
import AdminClientsPage from "@/app/admin/clients/page";
import type { AdminCustomerSummary, AdminOrderSummary, AdminReturn } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  useAdminQuery: vi.fn(),
  listAdminOrders: vi.fn(),
  listAdminReturns: vi.fn(),
  listAdminCustomers: vi.fn(),
}));

vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title, description }: { title: string; description: string }) => (
    <header><h1>{title}</h1><p>{description}</p></header>
  ),
  AdminTable: ({ children }: { children: React.ReactNode }) => <table>{children}</table>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <p aria-label="Loading">Loading</p>,
  NotConnected: ({ feature }: { feature: string }) => <p>Disabled: {feature}</p>,
  useAdminQuery: mocks.useAdminQuery,
}));
vi.mock("@/lib/api/admin", () => ({
  listAdminOrders: mocks.listAdminOrders,
  listAdminReturns: mocks.listAdminReturns,
  listAdminCustomers: mocks.listAdminCustomers,
}));

const order: AdminOrderSummary = {
  orderNumber: "ORD-100",
  status: "PAID",
  customerName: "Mira Stone",
  customerEmail: "mira@example.com",
  itemCount: 2,
  totalPaise: 125000,
  createdAt: "2026-01-01T10:00:00Z",
  paidAt: null,
};
const returnItem: AdminReturn = {
  id: "return/1",
  returnNumber: "RET-100",
  orderNumber: "ORD-100",
  status: "REQUESTED",
  reason: "Changed my mind",
  details: "",
  requestedAt: "2026-01-01T10:00:00Z",
  customerName: "Mira Stone",
  customerEmail: "mira@example.com",
  items: [],
  refundPaise: null,
  shipment: null,
  history: [],
};
const client: AdminCustomerSummary = {
  id: "client/1",
  fullName: "Mira Stone",
  email: "mira@example.com",
  phone: "+14165550100",
  emailVerified: true,
  createdAt: "2026-01-01T10:00:00Z",
  orderCount: 3,
  totalSpentPaise: 300000,
};

function lastLoader() {
  return mocks.useAdminQuery.mock.calls[mocks.useAdminQuery.mock.calls.length - 1][1] as () => Promise<unknown>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAdminQuery.mockReset();
  mocks.useAdminQuery.mockReturnValue({
    data: { items: [], page: 0, totalPages: 0 },
    loading: false,
    off: false,
  });
  mocks.listAdminOrders.mockResolvedValue({ items: [order], page: 0, totalPages: 2 });
  mocks.listAdminReturns.mockResolvedValue({ items: [returnItem], page: 0, totalPages: 1 });
  mocks.listAdminCustomers.mockResolvedValue({ items: [client], page: 0, totalPages: 2 });
});

describe("admin list pages", () => {
  it("searches, filters, paginates, and displays order rows and states", async () => {
    mocks.useAdminQuery.mockImplementation((_feature, _loader, dependencies) => ({
      data: { items: [order], page: Number(dependencies?.[2] ?? 0), totalPages: 2 },
      loading: false,
      off: false,
    }));
    const { rerender } = render(<AdminOrdersPage />);
    expect(screen.getByText("ORD-100")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View" })).toHaveAttribute("href", "/admin/orders/ORD-100");
    fireEvent.change(screen.getByLabelText("Filter orders by status"), { target: { value: "PAID" } });
    fireEvent.change(screen.getByLabelText("Search orders"), { target: { value: "  Mira  " } });
    fireEvent.submit(screen.getByLabelText("Search orders").closest("form")!);
    await lastLoader()();
    expect(mocks.listAdminOrders).toHaveBeenLastCalledWith({ q: "Mira", status: "PAID", page: 0, size: 20 });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    mocks.useAdminQuery.mockReturnValue({ data: undefined, loading: true, off: true, error: "Orders offline" });
    rerender(<AdminOrdersPage />);
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Orders offline");
    expect(screen.getByText("Disabled: adminOrders")).toBeInTheDocument();
    mocks.useAdminQuery.mockReturnValue({ data: { items: [], page: 0, totalPages: 0 }, loading: false, off: false });
    rerender(<AdminOrdersPage />);
    expect(screen.getByText("No orders found.")).toBeInTheDocument();
  });

  it("filters return requests and renders null and numeric refund values", async () => {
    const paidReturn = { ...returnItem, id: "return-2", status: "REFUNDED" as const, refundPaise: 50000 };
    mocks.useAdminQuery.mockReturnValue({
      data: { items: [returnItem, paidReturn], page: 0, totalPages: 1 },
      loading: false,
      off: false,
    });
    const { rerender } = render(<AdminReturnsPage />);
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.getByText("$500")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Review" })[0]).toHaveAttribute("href", "/admin/returns/return%2F1");
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "REQUESTED" } });
    await lastLoader()();
    expect(mocks.listAdminReturns).toHaveBeenCalledWith({ status: "REQUESTED" });

    mocks.useAdminQuery.mockReturnValue({ data: { items: [], page: 0, totalPages: 0 }, loading: false, off: true, error: "Returns offline" });
    rerender(<AdminReturnsPage />);
    expect(screen.getByText("Disabled: adminReturns")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Returns offline");
    expect(screen.getByText("No return requests found.")).toBeInTheDocument();
  });

  it("searches and paginates customers, including optional phone and verification labels", async () => {
    const unverified = { ...client, id: "client-2", phone: null, emailVerified: false };
    mocks.useAdminQuery.mockImplementation((_feature, _loader, dependencies) => ({
      data: { items: [client, unverified], page: Number(dependencies?.[1] ?? 0), totalPages: 2 },
      loading: false,
      off: false,
    }));
    const { rerender } = render(<AdminClientsPage />);
    expect(screen.getByText(/14165550100/)).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Not verified")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View" })[0]).toHaveAttribute("href", "/admin/clients/client%2F1");
    fireEvent.change(screen.getByPlaceholderText("Name, email, or phone"), { target: { value: "mira" } });
    await lastLoader()();
    expect(mocks.listAdminCustomers).toHaveBeenLastCalledWith({ q: "mira", page: 0, size: 20 });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();

    mocks.useAdminQuery.mockReturnValue({ data: { items: [], page: 0, totalPages: 0 }, loading: false, off: true, error: "Customers offline" });
    rerender(<AdminClientsPage />);
    await waitFor(() => expect(screen.getByText("No customers found.")).toBeInTheDocument());
    expect(screen.getByText("Disabled: adminCustomers")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Customers offline");
  });
});
