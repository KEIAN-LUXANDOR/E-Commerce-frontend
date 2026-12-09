import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccountVaultPage from "@/app/account/vault/page";
import type { OrderSummary } from "@/lib/types/order";

const mocks = vi.hoisted(() => ({ listOrders: vi.fn() }));

vi.mock("@/lib/api/orders", () => ({ listOrders: mocks.listOrders }));

function order(orderNumber: string, status: OrderSummary["status"]): OrderSummary {
  return {
    orderNumber,
    status,
    createdAt: "2026-01-01T10:00:00Z",
    itemCount: 1,
    totalPaise: 100000,
    firstItemName: `Diamond ${orderNumber}`,
    firstItemImageUrl: null,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listOrders.mockResolvedValue({ items: [] });
});

describe("AccountVaultPage", () => {
  it("shows loading and empty-vault guidance", async () => {
    let resolve!: (value: { items: OrderSummary[] }) => void;
    mocks.listOrders.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    const loading = render(<AccountVaultPage />);
    expect(screen.getByText("Opening Secure Vault...")).toBeInTheDocument();
    expect(mocks.listOrders).toHaveBeenCalledWith(0, 50);
    loading.unmount();
    resolve({ items: [] });

    render(<AccountVaultPage />);
    expect(await screen.findByRole("heading", { name: "Your vault is currently empty" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Explore Certified Diamonds/ })).toHaveAttribute("href", "/diamonds");
    expect(screen.getByRole("link", { name: /Request Past Offline Dossier/ })).toHaveAttribute("href", "/contact");
  });

  it("includes only confirmed purchases and handles singular acquisition wording", async () => {
    mocks.listOrders.mockResolvedValueOnce({
      items: [
        order("PAID-1", "PAID"),
        order("SHIPPED-1", "SHIPPED"),
        order("DELIVERED-1", "DELIVERED"),
        order("CANCELLED-1", "CANCELLED"),
        order("REFUNDED-1", "REFUNDED"),
      ],
    });
    const { unmount } = render(<AccountVaultPage />);
    expect(await screen.findByText("Active Records (3 Acquisitions)")).toBeInTheDocument();
    const dossierLinks = screen.getAllByRole("link", { name: /View Order Dossier/ });
    expect(dossierLinks).toHaveLength(3);
    expect(dossierLinks[0]).toHaveAttribute("href", "/account/orders/PAID-1");
    expect(screen.getAllByRole("link", { name: "GIA Verify" })).toHaveLength(3);
    expect(screen.queryByText("Diamond CANCELLED-1")).not.toBeInTheDocument();
    unmount();

    mocks.listOrders.mockResolvedValueOnce({ items: [order("ONE", "PAID")] });
    render(<AccountVaultPage />);
    expect(await screen.findByText("Active Records (1 Acquisition)")).toBeInTheDocument();
  });

  it("returns to the empty state after either kind of load failure", async () => {
    mocks.listOrders.mockRejectedValueOnce(new Error("offline"));
    const { unmount } = render(<AccountVaultPage />);
    expect(await screen.findByRole("heading", { name: "Your vault is currently empty" })).toBeInTheDocument();
    unmount();

    mocks.listOrders.mockRejectedValueOnce("unknown");
    render(<AccountVaultPage />);
    expect(await screen.findByRole("heading", { name: "Your vault is currently empty" })).toBeInTheDocument();
  });
});
