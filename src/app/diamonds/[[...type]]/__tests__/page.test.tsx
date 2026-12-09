import { render, screen } from "@testing-library/react";
import { isValidElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DiamondsPage from "@/app/diamonds/[[...type]]/page";
import type { Product, ProductPage } from "@/lib/types/product";

const mocks = vi.hoisted(() => ({
  getProducts: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/lib/api/products", () => ({ getProducts: mocks.getProducts }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

const product: Product = {
  id: "diamond-1",
  slug: "round-diamond",
  name: "Round Diamond",
  description: "Certified round stone",
  diamond: {
    origin: "NATURAL",
    shape: "ROUND",
    carat: 1.2,
    color: "D",
    clarity: "VS1",
    cut: "EXCELLENT",
    polish: "EXCELLENT",
    symmetry: "EXCELLENT",
    fluorescence: "NONE",
    lab: "GIA",
    quickShip: true,
  },
  images: [{ url: "/round.webp", altText: "Round diamond" }],
  variants: [{
    id: "variant-1",
    sku: "KL-ROUND-1",
    name: "Round Diamond",
    pricePaise: 100000,
    mrpPaise: 120000,
    inStock: true,
  }],
};

function productPage(items: Product[] = [product]): ProductPage {
  return { items, page: 0, size: 8, totalItems: items.length, totalPages: 2 };
}

async function renderDiamonds(type?: string[], search: Record<string, string> = {}) {
  const suspense = DiamondsPage({
    params: Promise.resolve({ type }),
    searchParams: Promise.resolve(search),
  });
  if (!isValidElement<{ children: ReactNode }>(suspense)) {
    throw new Error("Expected the catalogue page to be rendered inside Suspense.");
  }
  const page = suspense.props.children;
  if (!isValidElement<Record<string, unknown>>(page) || typeof page.type !== "function") {
    throw new Error("Expected the catalogue page to be rendered inside Suspense.");
  }
  const renderPage = page.type as (props: Record<string, unknown>) => Promise<ReactNode>;
  return render(await renderPage(page.props));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getProducts.mockResolvedValue(productPage());
});

describe("DiamondsPage", () => {
  it("renders a natural collection, shape navigation, product grid, and paging", async () => {
    await renderDiamonds(["natural"], { shape: "ROUND", page: "0" });

    expect(screen.getByRole("heading", { name: "Natural Diamonds" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Diamond collection" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Natural" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("navigation", { name: "Diamond shape filters" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Round" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("article")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Pages" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Speak to our team" })).toHaveAttribute("href", "/contact");
  });

  it("renders the list view and preserves filters in collection links", async () => {
    await renderDiamonds(undefined, { view: "list", color: "D", q: "round" });

    expect(screen.getByRole("heading", { name: "Loose Diamonds" })).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("1.20 ct")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Natural" })).toHaveAttribute("href", "/diamonds/natural?q=round&color=D&view=list");
  });

  it("renders empty and API-error states without inventing products", async () => {
    mocks.getProducts.mockResolvedValueOnce(productPage([]));
    const empty = await renderDiamonds(["lab-grown"]);
    expect(screen.getByRole("heading", { name: "No results found" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Lab-Grown Diamonds" })).toBeInTheDocument();

    empty.unmount();
    mocks.getProducts.mockRejectedValueOnce(new Error("Catalog unavailable"));
    await renderDiamonds();
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByText("Catalog unavailable")).toBeInTheDocument();
  });
});
