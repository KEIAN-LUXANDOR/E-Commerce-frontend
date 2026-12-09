import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import OrderTrackingPage from "@/app/order-tracking/page";
import type { TrackingResult } from "@/lib/types/order";

const mocks = vi.hoisted(() => ({
  trackOrder: vi.fn(),
  isEnabled: vi.fn(() => true),
}));

vi.mock("@/config/features", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/api/orders", () => ({ trackOrder: mocks.trackOrder }));

const tracking: TrackingResult = {
  orderNumber: "KL1001",
  status: "SHIPPED",
  placedAt: "2026-11-20T12:00:00Z",
  deliverTo: { city: "Surat", pincode: "395007" },
  shipment: {
    courier: "Secure Courier",
    trackingNumber: "AWB1001",
    trackingUrl: "https://carrier.example/track/AWB1001",
    shippedAt: "2026-11-21T12:00:00Z",
    deliveredAt: null,
  },
  timeline: [],
};

function fillTrackingForm() {
  fireEvent.change(screen.getByLabelText(/Order Number/), { target: { value: " KL1001 " } });
  fireEvent.change(screen.getByLabelText(/Account Email/), { target: { value: " CLIENT@EXAMPLE.COM " } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isEnabled.mockReturnValue(true);
});

describe("OrderTrackingPage", () => {
  it("validates credentials, normalizes lookup values, and renders shipment details", async () => {
    mocks.trackOrder.mockResolvedValueOnce(tracking);
    render(<OrderTrackingPage />);
    const form = screen.getByRole("button", { name: "Locate Consignment" }).closest("form")!;
    fireEvent.submit(form);
    expect(screen.getByText("Please enter both your order number and email address.")).toBeInTheDocument();
    expect(mocks.trackOrder).not.toHaveBeenCalled();

    fillTrackingForm();
    fireEvent.submit(form);
    expect(await screen.findByRole("heading", { name: "Order #KL1001" })).toBeInTheDocument();
    expect(mocks.trackOrder).toHaveBeenCalledWith({
      orderNumber: "KL1001",
      email: "client@example.com",
    });
    expect(screen.getByText("Secure Courier")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open tracking page" })).toHaveAttribute(
      "href",
      "https://carrier.example/track/AWB1001",
    );
    expect(screen.getByText("Shipped")).toBeInTheDocument();
  });

  it("shows not-found and API errors and clears stale tracking data", async () => {
    mocks.trackOrder.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("Service unavailable"));
    render(<OrderTrackingPage />);
    fillTrackingForm();
    const form = screen.getByRole("button", { name: "Locate Consignment" }).closest("form")!;
    fireEvent.submit(form);
    await screen.findByText(/No shipment found matching/);

    fireEvent.submit(form);
    await screen.findByText("Service unavailable");
    expect(screen.queryByText("Order #KL1001")).not.toBeInTheDocument();
  });

  it("shows unavailable shipment details and uses support guidance when tracking is disabled", async () => {
    mocks.trackOrder.mockResolvedValueOnce({ ...tracking, shipment: null });
    const { rerender } = render(<OrderTrackingPage />);
    fillTrackingForm();
    fireEvent.submit(screen.getByRole("button", { name: "Locate Consignment" }).closest("form")!);
    expect(await screen.findByText("To be confirmed")).toBeInTheDocument();
    expect(screen.getByText("Assigned on Dispatch")).toBeInTheDocument();
    expect(screen.getByText("Shared once dispatched")).toBeInTheDocument();

    mocks.isEnabled.mockReturnValue(false);
    rerender(<OrderTrackingPage />);
    fillTrackingForm();
    fireEvent.submit(screen.getByRole("button", { name: "Locate Consignment" }).closest("form")!);
    await waitFor(() => expect(screen.getByText(/Online tracking isn't switched on yet/)).toBeInTheDocument());
    expect(mocks.trackOrder).toHaveBeenCalledTimes(1);
  });
});
