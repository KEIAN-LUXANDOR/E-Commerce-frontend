import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminOrderDetail } from "@/components/admin/AdminOrderDetail";
import type { AdminOrder } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  query: { data: undefined as unknown, error: undefined as string | undefined, loading: false, off: false, reload: vi.fn() },
  cancelAdminOrder: vi.fn(),
  getAdminOrder: vi.fn(),
  markAdminOrderDelivered: vi.fn(),
  shipAdminOrder: vi.fn(),
  isEnabled: vi.fn(() => true),
}));

vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <p role="status">Loading order</p>,
  NotConnected: () => <p>Backend unavailable</p>,
  useAdminQuery: () => mocks.query,
}));
vi.mock("@/config/features", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/api/admin", () => ({
  cancelAdminOrder: mocks.cancelAdminOrder,
  getAdminOrder: mocks.getAdminOrder,
  markAdminOrderDelivered: mocks.markAdminOrderDelivered,
  shipAdminOrder: mocks.shipAdminOrder,
}));
vi.mock("@/lib/api/orders", () => ({ invoiceUrl: (orderNumber: string) => `/invoice/${orderNumber}` }));

afterEach(() => {
  vi.restoreAllMocks();
});

const order: AdminOrder = {
  orderNumber: "KL1001",
  status: "PAID",
  createdAt: "2026-11-20T12:00:00Z",
  expiresAt: "2026-11-21T12:00:00Z",
  paidAt: "2026-11-20T13:00:00Z",
  cancelledAt: null,
  cancelReason: null,
  items: [{
    lineNumber: 1,
    productSlug: "round-stone",
    productName: "Round Stone",
    sku: "KL-ROUND-1",
    description: "1.20 ct · D · VS1 · GIA",
    imageUrl: null,
    pricePaise: 100000,
  }],
  subtotalPaise: 100000,
  shippingPaise: 0,
  discountPaise: 0,
  totalPaise: 100000,
  currency: "USD",
  shippingAddress: {
    fullName: "Mira Shah",
    phone: "5551000",
    line1: "1 Diamond Lane",
    line2: null,
    landmark: null,
    city: "Surat",
    state: "Gujarat",
    pincode: "395007",
    countryCode: "IN",
  },
  customer: { id: "customer-1", fullName: "Mira Shah", email: "mira@example.com", phone: null },
  payment: null,
  history: [],
  notes: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.query.data = order;
  mocks.query.error = undefined;
  mocks.query.loading = false;
  mocks.query.off = false;
  mocks.isEnabled.mockReturnValue(true);
  mocks.shipAdminOrder.mockResolvedValue(undefined);
  mocks.cancelAdminOrder.mockResolvedValue(undefined);
  mocks.markAdminOrderDelivered.mockResolvedValue(undefined);
});

describe("AdminOrderDetail", () => {
  it("renders order details and submits shipment information", async () => {
    render(<AdminOrderDetail orderNumber="KL1001" />);
    expect(screen.getByRole("heading", { name: "Order KL1001" })).toBeInTheDocument();
    expect(screen.getByText("Round Stone")).toBeInTheDocument();
    expect(screen.getByText("Shipping address").parentElement).toHaveTextContent("India");
    expect(screen.getByRole("link", { name: "Download invoice" })).toHaveAttribute("href", "/invoice/KL1001");

    fireEvent.change(screen.getByLabelText("Courier"), { target: { value: "  Blue Dart  " } });
    fireEvent.change(screen.getByLabelText("Tracking number"), { target: { value: " AWB-1001 " } });
    const form = screen.getByRole("button", { name: "Mark shipped" }).closest("form")!;
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.shipAdminOrder).toHaveBeenCalledWith(
      "KL1001",
      { courier: "  Blue Dart  ", trackingNumber: " AWB-1001 ", trackingUrl: undefined },
    ));
    expect(mocks.query.reload).toHaveBeenCalled();
  });

  it("confirms cancellation and marks shipped orders delivered", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<AdminOrderDetail orderNumber="KL1001" />);
    fireEvent.change(screen.getByLabelText("Cancellation reason"), { target: { value: " Duplicate order " } });
    fireEvent.submit(screen.getByRole("button", { name: "Cancel order" }).closest("form")!);
    expect(mocks.cancelAdminOrder).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.submit(screen.getByRole("button", { name: "Cancel order" }).closest("form")!);
    await waitFor(() => expect(mocks.cancelAdminOrder).toHaveBeenCalledWith("KL1001", "Duplicate order"));

    mocks.query.data = { ...order, status: "SHIPPED" };
    const { rerender } = render(<AdminOrderDetail orderNumber="KL1001" />);
    fireEvent.click(screen.getByRole("button", { name: "Mark delivered" }));
    await waitFor(() => expect(mocks.markAdminOrderDelivered).toHaveBeenCalledWith("KL1001"));
    rerender(<AdminOrderDetail orderNumber="KL1001" />);
  });

  it("surfaces API errors and feature-off or missing-order states", async () => {
    mocks.shipAdminOrder.mockRejectedValueOnce(new Error("Carrier rejected shipment"));
    render(<AdminOrderDetail orderNumber="KL1001" />);
    fireEvent.change(screen.getByLabelText("Courier"), { target: { value: "Courier" } });
    fireEvent.change(screen.getByLabelText("Tracking number"), { target: { value: "AWB-2" } });
    fireEvent.submit(screen.getByRole("button", { name: "Mark shipped" }).closest("form")!);
    expect(await screen.findByRole("alert")).toHaveTextContent("Carrier rejected shipment");

    mocks.query.off = true;
    const { rerender } = render(<AdminOrderDetail orderNumber="KL1001" />);
    expect(screen.getByText("Backend unavailable")).toBeInTheDocument();
    mocks.query.off = false;
    mocks.query.data = undefined;
    rerender(<AdminOrderDetail orderNumber="KL1001" />);
    expect(screen.getByText("Order not found.")).toBeInTheDocument();
  });
});
