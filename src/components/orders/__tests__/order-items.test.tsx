import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrderItems } from "@/components/orders/OrderBits";
import { orderItem } from "./fixtures";

describe("OrderItems", () => {
  it("renders product details, SKU, price, and encoded product link", () => {
    render(<OrderItems items={[orderItem]} />);
    expect(screen.getByRole("link", { name: /Oval diamond/ }))
      .toHaveAttribute("href", "/diamond/oval-diamond");
    expect(screen.getByText("Stock No. KL-OV-01")).toBeInTheDocument();
    expect(screen.getByText("1.20 ct · F · VS1 · IGI")).toBeInTheDocument();
    expect(screen.getByText("$1,850")).toBeInTheDocument();
  });

  it("uses accessible image text and omits an empty description", () => {
    render(<OrderItems items={[{ ...orderItem, imageUrl: "/diamond.jpg", description: null }]} />);
    expect(screen.getByRole("img", { name: "Oval diamond" })).toHaveAttribute("src", "/diamond.jpg");
    expect(screen.queryByText("1.20 ct · F · VS1 · IGI")).not.toBeInTheDocument();
  });

  it("renders the artwork fallback when no product image exists", () => {
    render(<OrderItems items={[orderItem]} />);
    expect(screen.getByRole("link", { name: /Oval diamond/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Round diamond illustration" })).toBeInTheDocument();
  });
});
