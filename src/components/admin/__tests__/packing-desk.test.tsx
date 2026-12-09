import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PackingDesk } from "@/components/admin/packing-desk";
import type { PackingOrder } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({ useAdminQuery: vi.fn() }));

vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title, description }: { title: string; description: string }) => (
    <header><h1>{title}</h1><p>{description}</p></header>
  ),
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <p aria-label="Loading">Loading</p>,
  NotConnected: ({ feature }: { feature: string }) => <p>Disabled: {feature}</p>,
  useAdminQuery: mocks.useAdminQuery,
}));

const orders: PackingOrder[] = [
  {
    orderNumber: "ORD-100",
    paidAt: "2026-01-01T00:00:00Z",
    shipTo: { fullName: "Mira Stone", city: "Toronto", state: "Ontario", pincode: "M5V3A8" },
    items: [
      { sku: "KL-001", productName: "Round diamond", description: "Natural, 1 ct", imageUrl: null, certificateNumber: "GIA-001" },
      { sku: "KL-002", productName: "Oval diamond", description: null, imageUrl: null, certificateNumber: null },
    ],
  },
  {
    orderNumber: "ORD/200",
    paidAt: "2026-01-02T00:00:00Z",
    shipTo: { fullName: "Alex Gem", city: "Ottawa", state: "Ontario", pincode: "K1A0B1" },
    items: [{ sku: "KL-003", productName: "Pear diamond", description: null, imageUrl: null, certificateNumber: null }],
  },
];

beforeEach(() => {
  mocks.useAdminQuery.mockReset();
  mocks.useAdminQuery.mockReturnValue({ data: orders, loading: false, off: false });
});

describe("PackingDesk", () => {
  it("reports scan misses and duplicates, then permits shipping when every item is picked", async () => {
    render(<PackingDesk />);
    expect(screen.getByText("0 of 2 items verified. Verify all items to continue.")).toBeInTheDocument();
    const input = screen.getByLabelText("Scan or enter SKU");
    const form = input.closest("form")!;

    fireEvent.change(input, { target: { value: "unknown" } });
    fireEvent.submit(form);
    expect(screen.getByText("SKU unknown is not on order ORD-100.")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: " kl-001 " } });
    fireEvent.submit(form);
    expect(await screen.findByText("KL-001 verified and marked as picked.")).toBeInTheDocument();
    expect(screen.getByText(/Certificate GIA-001/)).toBeInTheDocument();
    expect(input).toHaveValue("");

    fireEvent.change(input, { target: { value: "KL-001" } });
    fireEvent.submit(form);
    expect(screen.getByText("KL-001 is already marked as picked.")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Picked KL-002"));
    await waitFor(() => expect(screen.getByRole("link", { name: "Continue to shipping" })).toHaveAttribute(
      "href",
      "/admin/orders/ORD-100",
    ));
  });

  it("switches orders, supports unchecking items, loading/errors, and empty results", () => {
    const { rerender } = render(<PackingDesk />);
    fireEvent.change(screen.getByLabelText("Picked KL-001"), { target: { checked: true } });
    fireEvent.change(screen.getByLabelText("Order"), { target: { value: "ORD/200" } });
    expect(screen.getByText("Alex Gem")).toBeInTheDocument();
    expect(screen.getByText("0 of 1 items verified. Verify all items to continue.")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Picked KL-003"));
    expect(screen.getByRole("link", { name: "Continue to shipping" })).toHaveAttribute(
      "href",
      "/admin/orders/ORD%2F200",
    );

    mocks.useAdminQuery.mockReturnValue({ data: undefined, loading: true, off: false, error: "API down" });
    rerender(<PackingDesk />);
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("API down");

    mocks.useAdminQuery.mockReturnValue({ data: [], loading: false, off: true });
    rerender(<PackingDesk />);
    expect(screen.getByText("Disabled: adminOrders")).toBeInTheDocument();
    expect(screen.getByText("No paid orders are waiting to be packed.")).toBeInTheDocument();
  });
});
