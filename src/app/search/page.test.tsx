import { isValidElement, type ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SearchPage from "@/app/search/page";
import type { Product } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({ getProducts: vi.fn() }));

vi.mock("@/lib/api/products", () => ({ getProducts: mocks.getProducts }));
vi.mock("@/components/catalog/ListingState", () => ({
  ListingProvider: ({ children, view }: { children: ReactNode; view: string }) => <div data-testid="listing" data-view={view}>{children}</div>,
  ListingResults: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  ListingState: ({ kind, message }: { kind: string; message: string }) => <p role="alert">{kind}: {message}</p>,
}));
vi.mock("@/components/catalog/ListingToolbar", () => ({
  ListingToolbar: ({ total }: { total: number }) => <p>Toolbar total: {total}</p>,
}));
vi.mock("@/components/catalog/ProductGrid", () => ({
  ProductGrid: ({ products }: { products: Product[] }) => <p>Grid products: {products.length}</p>,
}));
vi.mock("@/components/catalog/ProductTable", () => ({
  ProductTable: ({ products }: { products: Product[] }) => <p>Table products: {products.length}</p>,
}));
vi.mock("@/components/catalog/Pagination", () => ({
  Pagination: ({ totalPages }: { totalPages: number }) => <p>Pages: {totalPages}</p>,
}));
vi.mock("@/components/layout/SearchBox", () => ({ SearchBox: () => <input aria-label="Search input" /> }));

const product: Product = {
  id: "p-1",
  slug: "oval-diamond",
  name: "Oval diamond",
  description: null,
  diamond: null,
  images: [],
  variants: [],
};

async function renderSearch(searchParams: Record<string, string | string[] | undefined>) {
  const suspense = SearchPage({ searchParams: Promise.resolve(searchParams) });
  if (!isValidElement<{ children: ReactNode }>(suspense)) {
    throw new Error("Expected search results to render inside Suspense.");
  }
  const page = suspense.props.children;
  if (!isValidElement<Record<string, unknown>>(page) || typeof page.type !== "function") {
    throw new Error("Expected search results to render inside Suspense.");
  }
  const renderPage = page.type as (props: Record<string, unknown>) => Promise<ReactNode>;
  return render(await renderPage(page.props));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getProducts.mockResolvedValue({ items: [product], page: 0, size: 20, totalItems: 1, totalPages: 1 });
});

describe("SearchPage", () => {
  it("parses search text, renders table results, and paginates", async () => {
    mocks.getProducts.mockResolvedValue({ items: [product], page: 0, size: 20, totalItems: 21, totalPages: 2 });
    await renderSearch({ q: "1.5 ct oval lab F VS1", view: "list" });
    expect(screen.getByRole("heading", { name: "Results for “1.5 ct oval lab F VS1”" })).toBeInTheDocument();
    expect(screen.getByTestId("listing")).toHaveAttribute("data-view", "list");
    expect(screen.getByText("Table products: 1")).toBeInTheDocument();
    expect(screen.getByText("Pages: 2")).toBeInTheDocument();
    expect(mocks.getProducts).toHaveBeenCalledWith(expect.stringContaining("shape=OVAL"));
  });

  it("renders popular searches when the query is absent or not a single string", async () => {
    mocks.getProducts.mockResolvedValueOnce({ items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 });
    await renderSearch({ q: ["oval", "round"] });
    expect(screen.getByRole("heading", { name: "Search Diamonds" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No matching diamonds found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Quick-Ship Diamonds" })).toHaveAttribute("href", "/diamonds?quickShip=1");
    expect(screen.getByRole("link", { name: "Browse Full Catalogue" })).toHaveAttribute("href", "/diamonds");
  });

  it("shows product grids and distinguishes Error from non-Error API failures", async () => {
    const grid = await renderSearch({ q: "round" });
    expect(screen.getByText("Grid products: 1")).toBeInTheDocument();

    grid.unmount();
    mocks.getProducts.mockRejectedValueOnce(new Error("Search service unavailable"));
    const error = await renderSearch({ q: "oval" });
    expect(screen.getByRole("alert")).toHaveTextContent("error: Search service unavailable");

    error.unmount();
    mocks.getProducts.mockRejectedValueOnce("unknown");
    await renderSearch({ q: "pear" });
    expect(screen.getByRole("alert")).toHaveTextContent("error: Could not load search results.");
  });
});
