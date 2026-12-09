import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DiamondList } from "@/components/admin/DiamondList";
import type { AdminProduct } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  useAdminQuery: vi.fn(),
  listAdminProducts: vi.fn(),
}));

vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  AdminTable: ({ children }: { children: React.ReactNode }) => <table>{children}</table>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <p role="status">Loading</p>,
  NotConnected: ({ feature }: { feature: string }) => <p>Disabled: {feature}</p>,
  useAdminQuery: mocks.useAdminQuery,
}));
vi.mock("@/lib/api/admin", () => ({ listAdminProducts: mocks.listAdminProducts }));

const product: AdminProduct = {
  id: "diamond/1",
  slug: "oval-diamond",
  name: "Oval Diamond",
  description: null,
  status: "ACTIVE",
  diamond: null,
  images: [],
  variant: { id: "v-1", sku: "KL-001", pricePaise: 100000, mrpPaise: null, stockQuantity: 2, active: true },
  everOrdered: false,
  createdAt: "2026-01-01T10:00:00Z",
  updatedAt: "2026-01-02T10:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAdminQuery.mockReturnValue({
    data: { items: [product], page: 0, totalPages: 2, totalItems: 21 },
    loading: false,
    off: false,
  });
});

describe("DiamondList", () => {
  it("filters inventory, navigates pages, and renders product details", async () => {
    const { rerender } = render(<DiamondList />);
    expect(screen.getByText("KL-001")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/admin/diamonds/diamond/1");
    expect(screen.getByText("Page 1 of 2 · 21 diamonds")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search diamonds"), { target: { value: "Oval" } });
    fireEvent.change(screen.getByLabelText("Filter by status"), { target: { value: "ACTIVE" } });
    const loader = mocks.useAdminQuery.mock.calls.at(-1)?.[1] as () => Promise<unknown>;
    await loader();
    expect(mocks.listAdminProducts).toHaveBeenLastCalledWith({ q: "Oval", status: "ACTIVE", page: 0, size: 20 });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 1 of 2 · 21 diamonds")).toBeInTheDocument();
    mocks.useAdminQuery.mockReturnValue({ data: undefined, loading: true, off: true, error: "Inventory offline" });
    rerender(<DiamondList />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Inventory offline");
    expect(screen.getByText("Disabled: adminCatalog")).toBeInTheDocument();
  });

  it("shows the empty inventory state", () => {
    mocks.useAdminQuery.mockReturnValue({ data: { items: [], page: 0, totalPages: 0, totalItems: 0 }, loading: false, off: false });
    render(<DiamondList />);
    expect(screen.getByText("No diamonds match these filters.")).toBeInTheDocument();
  });
});
