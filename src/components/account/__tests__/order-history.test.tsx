import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrderHistory } from "@/components/account/order-history";
import { listOrders } from "@/lib/api/orders";
import type { OrderListPage } from "@/lib/types/order";

vi.mock("@/lib/api/orders", () => ({ listOrders: vi.fn() }));

const page = (number = 0, totalPages = 1): OrderListPage => ({
  page: number,
  size: 10,
  totalItems: totalPages * 10,
  totalPages,
  items: [{
    orderNumber: `KL-${number + 1}`,
    status: "PAID",
    createdAt: "2026-10-28T00:00:00.000Z",
    itemCount: 2,
    firstItemName: "Oval diamond",
    firstItemImageUrl: null,
    totalPaise: 185000,
  }],
});

const orders = vi.mocked(listOrders);

beforeEach(() => {
  orders.mockReset();
});

describe("OrderHistory", () => {
  it("shows an accessible loading state while the request is pending", () => {
    orders.mockReturnValue(new Promise(() => {}));
    render(<OrderHistory />);
    expect(screen.getByRole("status", { name: "Loading your orders" })).toBeInTheDocument();
    expect(screen.getByText("Gathering your purchase history…")).toBeInTheDocument();
  });

  it("renders order details, status, item count, price, and a safe detail link", async () => {
    orders.mockResolvedValue(page());
    render(<OrderHistory />);

    const link = await screen.findByRole("link", { name: "View order KL-1" });
    expect(link).toHaveAttribute("href", "/account/orders/KL-1");
    expect(screen.getByText("Your purchases")).toBeInTheDocument();
    expect(screen.getByText("Oval diamond")).toBeInTheDocument();
    expect(screen.getByText("and 1 more")).toBeInTheDocument();
    expect(screen.getByText("2 items")).toBeInTheDocument();
    expect(screen.getByText("Paid — being prepared")).toBeInTheDocument();
    expect(link).toHaveTextContent("$1,850");
    expect(orders).toHaveBeenCalledWith(0, 10);
  });

  it("formats a single item without the extra-items label", async () => {
    orders.mockResolvedValue({
      ...page(),
      items: [{ ...page().items[0], itemCount: 1 }],
    });
    render(<OrderHistory />);
    await screen.findByRole("link", { name: "View order KL-1" });
    expect(screen.getByText("1 item")).toBeInTheDocument();
    expect(screen.queryByText(/and \d+ more/)).not.toBeInTheDocument();
  });

  it("shows the empty state and catalogue link", async () => {
    orders.mockResolvedValue({ ...page(), items: [], totalItems: 0 });
    render(<OrderHistory />);
    expect(await screen.findByText("Nothing here just yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Explore diamonds/ })).toHaveAttribute("href", "/diamonds");
  });

  it("shows a request error and retries the same page", async () => {
    orders.mockRejectedValueOnce(new Error("Service unavailable")).mockResolvedValueOnce(page());
    render(<OrderHistory />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(await screen.findByRole("link", { name: "View order KL-1" })).toBeInTheDocument();
    expect(orders).toHaveBeenCalledTimes(2);
    expect(orders).toHaveBeenLastCalledWith(0, 10);
  });

  it("uses a fallback message for non-Error failures", async () => {
    orders.mockRejectedValue("network failure");
    render(<OrderHistory />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load your orders.");
  });

  it("paginates forward and back, requesting ten orders per page", async () => {
    orders.mockImplementation(async (requestedPage) => page(requestedPage, 2));
    render(<OrderHistory />);

    await screen.findByRole("link", { name: "View order KL-1" });
    expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(await screen.findByRole("link", { name: "View order KL-2" })).toBeInTheDocument();
    await waitFor(() => expect(orders).toHaveBeenLastCalledWith(1, 10));

    expect(screen.getByRole("button", { name: /Previous/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Next/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Previous/ }));
    expect(await screen.findByRole("link", { name: "View order KL-1" })).toBeInTheDocument();
    await waitFor(() => expect(orders).toHaveBeenLastCalledWith(0, 10));
  });

  it("does not render pagination for a single-page result", async () => {
    orders.mockResolvedValue(page());
    render(<OrderHistory />);
    await screen.findByRole("link", { name: "View order KL-1" });
    expect(screen.queryByRole("navigation", { name: "Order pages" })).not.toBeInTheDocument();
  });

  it("encodes unusual order numbers in detail links", async () => {
    orders.mockResolvedValue({
      ...page(),
      items: [{ ...page().items[0], orderNumber: "KL/1?x" }],
    });
    render(<OrderHistory />);
    expect(await screen.findByRole("link", { name: "View order KL/1?x" }))
      .toHaveAttribute("href", "/account/orders/KL%2F1%3Fx");
  });

  it("exposes the order date and current page accessibly", async () => {
    orders.mockResolvedValue(page(0, 3));
    render(<OrderHistory />);
    await screen.findByRole("link", { name: "View order KL-1" });
    expect(screen.getByRole("navigation", { name: "Order pages" })).toHaveTextContent("Page 1 of 3");
    expect(document.querySelector('time[datetime="2026-10-28T00:00:00.000Z"]')).toBeInTheDocument();
  });

  it("shows loading state during page changes and then the new results", async () => {
    let resolveNext!: (value: OrderListPage) => void;
    const nextPage = new Promise<OrderListPage>((resolve) => {
      resolveNext = resolve;
    });
    orders.mockImplementation((requestedPage) =>
      requestedPage === 0 ? Promise.resolve(page(0, 2)) : nextPage,
    );
    render(<OrderHistory />);
    await screen.findByRole("link", { name: "View order KL-1" });

    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByRole("status", { name: "Loading your orders" })).toBeInTheDocument();
    resolveNext(page(1, 2));
    expect(await screen.findByRole("link", { name: "View order KL-2" })).toBeInTheDocument();
  });

  it("shows no previous or next controls when there are no orders", async () => {
    orders.mockResolvedValue({ ...page(), items: [], totalItems: 0 });
    render(<OrderHistory />);
    await screen.findByText("Nothing here just yet.");
    expect(screen.queryByRole("navigation", { name: "Order pages" })).not.toBeInTheDocument();
  });
});
