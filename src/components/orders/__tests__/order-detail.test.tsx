import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrderDetail } from "@/components/orders/OrderDetail";
import { isEnabled } from "@/config/features";
import { cancelOrder, getOrder } from "@/lib/api/orders";
import { orderItem, shippingAddress } from "./fixtures";
import type { Order } from "@/lib/types/order";

vi.mock("@/config/features", () => ({ isEnabled: vi.fn(() => true) }));
vi.mock("@/lib/api/orders", () => ({
  cancelOrder: vi.fn(),
  getOrder: vi.fn(),
  invoiceUrl: vi.fn(() => "/invoice/KL-1"),
}));
vi.mock("@/components/common/NotAvailableYet", () => ({
  NotAvailableYet: ({ title, children }: { title: string; children: React.ReactNode }) => <div>{title}{children}</div>,
}));
vi.mock("@/components/common/Spinner", () => ({
  Spinner: ({ label }: { label: string }) => <div role="status">{label}</div>,
}));
vi.mock("@/components/orders/OrderBits", () => ({
  AddressBlock: () => <div>Address block</div>,
  formatDate: () => "28 Oct 2026",
  formatDateTime: () => "28 Oct 2026, 5:30 am",
  OrderItems: () => <div>Order items</div>,
  OrderProgress: () => <div>Order progress</div>,
  OrderStatusBadge: () => <div>Order status</div>,
  PaymentCountdown: () => <span>Countdown</span>,
}));
vi.mock("@/components/orders/PayNow", () => ({
  PayNow: () => <button>Pay order</button>,
}));
vi.mock("@/components/orders/ReturnRequest", () => ({
  ReturnRequest: ({ onDone }: { onDone: () => void }) => <button onClick={onDone}>Request return</button>,
}));

const feature = vi.mocked(isEnabled);
const fetchOrder = vi.mocked(getOrder);
const cancel = vi.mocked(cancelOrder);

function makeOrder(status: Order["status"] = "PAID"): Order {
  return {
    orderNumber: "KL-1",
    status,
    createdAt: "2026-10-28T00:00:00.000Z",
    expiresAt: "2026-10-28T01:00:00.000Z",
    paidAt: null,
    cancelledAt: null,
    cancelReason: null,
    items: [orderItem],
    subtotalPaise: 185000,
    shippingPaise: 0,
    discountPaise: 0,
    totalPaise: 185000,
    currency: "USD",
    shippingAddress,
  };
}

beforeEach(() => {
  feature.mockReturnValue(true);
  fetchOrder.mockReset();
  cancel.mockReset();
});

describe("OrderDetail", () => {
  it("loads an order and renders paid details and invoice link", async () => {
    fetchOrder.mockResolvedValue(makeOrder());
    render(<OrderDetail id="KL-1" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading your order");
    expect(await screen.findByText("Order KL-1")).toBeInTheDocument();
    expect(screen.getByText("Order items")).toBeInTheDocument();
    expect(screen.getByText("Address block")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download invoice" })).toHaveAttribute("href", "/invoice/KL-1");
    expect(fetchOrder).toHaveBeenCalledWith("KL-1");
  });

  it("shows feature-unavailable, missing-order, and load-error states", async () => {
    feature.mockReturnValue(false);
    const unavailable = render(<OrderDetail id="KL-1" />);
    expect(screen.getByText(/Order details are not available yet/)).toBeInTheDocument();
    expect(fetchOrder).not.toHaveBeenCalled();
    unavailable.unmount();

    feature.mockReturnValue(true);
    fetchOrder.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("Load failed"));
    const missing = render(<OrderDetail id="KL-2" />);
    expect(await screen.findByText("We couldn’t find order KL-2")).toBeInTheDocument();
    missing.unmount();
    render(<OrderDetail id="KL-3" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Load failed");
  });

  it("supports cancelling pending orders and respects confirmation", async () => {
    fetchOrder.mockResolvedValue(makeOrder("PENDING_PAYMENT"));
    cancel.mockResolvedValue(makeOrder("CANCELLED"));
    vi.stubGlobal("confirm", vi.fn().mockReturnValue(false));
    render(<OrderDetail id="KL-1" />);
    await screen.findByText("Countdown");
    fireEvent.click(screen.getByRole("button", { name: "Cancel order" }));
    expect(cancel).not.toHaveBeenCalled();

    vi.mocked(window.confirm).mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Cancel order" }));
    expect(await screen.findByText(/This order was cancelled/)).toBeInTheDocument();
    expect(cancel).toHaveBeenCalledWith("KL-1");
  });

  it("shows shipment tracking and delivered return request", async () => {
    fetchOrder.mockResolvedValue({
      ...makeOrder("DELIVERED"),
      shipment: {
        courier: "Courier Co",
        trackingNumber: "TRACK-1",
        trackingUrl: "https://carrier.example/track",
        shippedAt: "2026-10-28T00:00:00.000Z",
        deliveredAt: "2026-10-29T00:00:00.000Z",
      },
    });
    render(<OrderDetail id="KL-1" />);
    expect(await screen.findByText(/Sent with Courier Co/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Track with the courier/ })).toHaveAttribute("rel", "noopener noreferrer");
    fireEvent.click(screen.getByRole("button", { name: "Request return" }));
    expect(fetchOrder).toHaveBeenCalledTimes(2);
  });

  it("shows existing return status instead of a new request", async () => {
    fetchOrder.mockResolvedValue({
      ...makeOrder("DELIVERED"),
      returnRequest: { returnNumber: "R-1", status: "REQUESTED", requestedAt: "2026-10-29T00:00:00.000Z" },
    });
    render(<OrderDetail id="KL-1" />);
    expect(await screen.findByText("R-1", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Return requested")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Request return" })).not.toBeInTheDocument();
  });
});
