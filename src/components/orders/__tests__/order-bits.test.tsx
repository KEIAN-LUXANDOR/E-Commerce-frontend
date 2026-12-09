import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrderProgress, OrderStatusBadge } from "@/components/orders/OrderBits";
import type { OrderStatus } from "@/lib/types/order";

describe("OrderStatusBadge", () => {
  it.each([
    ["PENDING_PAYMENT", "Waiting for payment"],
    ["PAID", "Paid — being prepared"],
    ["SHIPPED", "Shipped"],
    ["DELIVERED", "Delivered"],
    ["CANCELLED", "Cancelled"],
    ["REFUNDED", "Refunded"],
  ] as const)("labels %s orders", (status, label) => {
    render(<OrderStatusBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

describe("OrderProgress", () => {
  it.each([
    ["PAID", "Order confirmed"],
    ["SHIPPED", "On its way"],
    ["DELIVERED", "Delivered"],
  ] as const)("marks %s as the current step", (status, currentStep) => {
    render(<OrderProgress status={status} />);
    const progress = screen.getByRole("list", { name: "Order progress" });
    expect(within(progress).getByText(currentStep).closest("li"))
      .toHaveAttribute("aria-current", "step");
    expect(within(progress).getByText("Current stage")).toBeInTheDocument();
  });

  it.each(["PENDING_PAYMENT", "CANCELLED", "REFUNDED"] as OrderStatus[])(
    "hides delivery progress for %s orders",
    (status) => {
      const { container } = render(<OrderProgress status={status} />);
      expect(container).toBeEmptyDOMElement();
    },
  );
});
