import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchBox } from "@/components/layout/SearchBox";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  fetchProducts: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/lib/api/products-browser", () => ({ fetchProducts: mocks.fetchProducts }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/components/art/ShapeIcon", () => ({
  ShapeIcon: () => <span aria-hidden="true" />,
}));

const product: Product = {
  id: "diamond-1",
  slug: "round-brilliant",
  name: "Round brilliant diamond",
  description: null,
  diamond: {
    origin: "NATURAL",
    shape: "ROUND",
    carat: 1.25,
    color: "D",
    clarity: "VS1",
    cut: "EXCELLENT",
    polish: "EXCELLENT",
    symmetry: "EXCELLENT",
    fluorescence: "NONE",
    lab: "GIA",
    quickShip: true,
  },
  images: [],
  variants: [{
    id: "variant-1",
    sku: "ROUND-1",
    name: "One carat",
    pricePaise: 125000,
    mrpPaise: null,
    inStock: true,
  }],
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.fetchProducts.mockResolvedValue({ items: [product] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SearchBox", () => {
  it("debounces trimmed suggestions, renders product details, and closes on outside click", async () => {
    vi.useFakeTimers();
    render(<SearchBox placeholder="Find a diamond" />);
    const input = screen.getByRole("searchbox", { name: "Search diamonds" });
    fireEvent.change(input, { target: { value: "  ov " } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(220);
    });

    expect(mocks.fetchProducts).toHaveBeenCalledWith(
      { q: "ov", size: 5 },
      expect.any(AbortSignal),
    );
    expect(screen.getByRole("link", { name: /Round brilliant diamond/ })).toHaveAttribute(
      "href",
      "/diamond/round-brilliant",
    );
    expect(screen.getByText("1.25 ct · D · VS1 · GIA")).toBeInTheDocument();
    expect(screen.getByText("$1,250")).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("link", { name: /Round brilliant diamond/ })).not.toBeInTheDocument();
  });

  it("shows a no-match state after search errors and clears the current query", async () => {
    vi.useFakeTimers();
    mocks.fetchProducts.mockRejectedValueOnce(new Error("Catalog offline"));
    render(<SearchBox defaultValue="oval" />);
    fireEvent.focus(screen.getByRole("searchbox", { name: "Search diamonds" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(220);
    });
    expect(screen.getByText("No quick matches. Press Enter to search all diamonds.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("searchbox", { name: "Search diamonds" })).toHaveValue("");
    expect(screen.queryByText("No quick matches. Press Enter to search all diamonds.")).not.toBeInTheDocument();
  });

  it("submits a trimmed query and ignores an empty submit", () => {
    const onNavigate = vi.fn();
    render(<SearchBox defaultValue="  pear diamond  " onNavigate={onNavigate} />);
    fireEvent.submit(screen.getByRole("search"));

    expect(mocks.push).toHaveBeenCalledWith("/search?q=pear%20diamond");
    expect(onNavigate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    fireEvent.submit(screen.getByRole("search"));
    expect(mocks.push).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });
});
