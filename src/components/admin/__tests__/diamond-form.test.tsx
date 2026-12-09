import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DiamondForm } from "@/components/admin/diamond-form";
import type { AdminProduct } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  enabled: true,
  push: vi.fn(),
  createAdminProduct: vi.fn(),
  getAdminProduct: vi.fn(),
  updateAdminProduct: vi.fn(),
  query: {
    data: null as unknown,
    loading: false,
    error: undefined as string | undefined,
    reload: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("@/config/features", () => ({
  isEnabled: () => mocks.enabled,
}));
vi.mock("@/lib/api/admin", () => ({
  createAdminProduct: mocks.createAdminProduct,
  getAdminProduct: mocks.getAdminProduct,
  updateAdminProduct: mocks.updateAdminProduct,
}));
vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <div aria-label="Loading" />,
  NotConnected: () => <p>Admin catalog is unavailable.</p>,
  useAdminQuery: () => mocks.query,
}));

const existingProduct: AdminProduct = {
  id: "diamond-1",
  slug: "round-diamond",
  name: "Round diamond",
  description: "Existing description",
  status: "ACTIVE",
  diamond: {
    origin: "NATURAL",
    shape: "ROUND",
    carat: 1.25,
    color: "G",
    clarity: "VS2",
    cut: "EXCELLENT",
    polish: "EXCELLENT",
    symmetry: "EXCELLENT",
    fluorescence: "NONE",
    lab: "GIA",
    quickShip: false,
  },
  images: [],
  variant: {
    id: "variant-1",
    sku: "ROUND-1",
    pricePaise: 250000,
    mrpPaise: null,
    stockQuantity: 4,
    active: true,
  },
  everOrdered: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-02T00:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.enabled = true;
  mocks.getAdminProduct.mockResolvedValue(existingProduct);
  mocks.createAdminProduct.mockResolvedValue(existingProduct);
  mocks.updateAdminProduct.mockResolvedValue(existingProduct);
  mocks.query.data = null;
  mocks.query.loading = false;
  mocks.query.error = undefined;
});

describe("DiamondForm", () => {
  it("creates a trimmed product with converted currency and edited diamond grades", async () => {
    render(<DiamondForm />);
    await screen.findByLabelText("Name");

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "  Blue Oval  " } });
    fireEvent.change(screen.getByLabelText("SKU"), { target: { value: "  BO-01  " } });
    fireEvent.change(screen.getByLabelText("Price ($)"), { target: { value: "1234.56" } });
    fireEvent.change(screen.getByLabelText("Compare-at price ($, optional)"), { target: { value: "1500" } });
    fireEvent.change(screen.getByLabelText("Stock"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "ACTIVE" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "  Limited edition  " } });
    fireEvent.change(screen.getByLabelText("Origin"), { target: { value: "LAB_GROWN" } });
    fireEvent.change(screen.getByLabelText("Shape"), { target: { value: "OVAL" } });
    fireEvent.change(screen.getByLabelText("Carat"), { target: { value: "1.5" } });
    fireEvent.click(screen.getByLabelText("Quick ship"));
    fireEvent.submit(screen.getByRole("button", { name: "Create diamond" }).closest("form")!);

    await waitFor(() => expect(mocks.createAdminProduct).toHaveBeenCalledWith({
      name: "Blue Oval",
      description: "Limited edition",
      status: "ACTIVE",
      sku: "BO-01",
      pricePaise: 123456,
      mrpPaise: 150000,
      stockQuantity: 3,
      diamond: {
        origin: "LAB_GROWN",
        shape: "OVAL",
        carat: 1.5,
        color: "D",
        clarity: "VS1",
        cut: "EXCELLENT",
        polish: "EXCELLENT",
        symmetry: "EXCELLENT",
        fluorescence: "NONE",
        lab: "GIA",
        quickShip: true,
      },
    }));
    expect(mocks.push).toHaveBeenCalledWith("/admin/inventory");
  });

  it("rejects an invalid compare-at price or non-integer stock before making a request", async () => {
    render(<DiamondForm />);
    await screen.findByLabelText("Name");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Test diamond" } });
    fireEvent.change(screen.getByLabelText("SKU"), { target: { value: "TEST-1" } });
    fireEvent.change(screen.getByLabelText("Price ($)"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Compare-at price ($, optional)"), { target: { value: "99" } });
    fireEvent.submit(screen.getByRole("button", { name: "Create diamond" }).closest("form")!);

    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a valid price and an MRP that is at least the selling price.");
    expect(mocks.createAdminProduct).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Compare-at price ($, optional)"), { target: { value: "150" } });
    fireEvent.change(screen.getByLabelText("Stock"), { target: { value: "1.5" } });
    fireEvent.submit(screen.getByRole("button", { name: "Create diamond" }).closest("form")!);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Stock must be a whole number greater than or equal to zero."));
    expect(mocks.createAdminProduct).not.toHaveBeenCalled();
  });

  it("reports API exceptions and non-Error failures during save", async () => {
    render(<DiamondForm />);
    await screen.findByLabelText("Name");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Test diamond" } });
    fireEvent.change(screen.getByLabelText("SKU"), { target: { value: "TEST-1" } });
    fireEvent.change(screen.getByLabelText("Price ($)"), { target: { value: "100" } });

    mocks.createAdminProduct.mockRejectedValueOnce(new Error("SKU already exists"));
    fireEvent.click(screen.getByRole("button", { name: "Create diamond" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("SKU already exists");

    mocks.createAdminProduct.mockRejectedValueOnce("unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Create diamond" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not save this diamond."));
  });

  it("loads an existing product, updates it, and reloads the query after success", async () => {
    mocks.query.data = existingProduct;
    render(<DiamondForm productId="diamond-1" />);
    expect(await screen.findByDisplayValue("Round diamond")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2500")).toBeInTheDocument();
    expect(screen.getByDisplayValue("1.25")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Updated diamond" } });
    fireEvent.change(screen.getByLabelText("Compare-at price ($, optional)"), { target: { value: "2700" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(mocks.updateAdminProduct).toHaveBeenCalledWith(
      "diamond-1",
      expect.objectContaining({ name: "Updated diamond", pricePaise: 250000, mrpPaise: 270000 }),
    ));
    expect(mocks.query.reload).toHaveBeenCalledTimes(1);
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("shows loading, missing, failed, and disabled-feature states", async () => {
    mocks.query.loading = true;
    const loading = render(<DiamondForm productId="pending" />);
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
    loading.unmount();

    mocks.query.loading = false;
    const missing = render(<DiamondForm productId="missing" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Diamond not found.");
    missing.unmount();

    mocks.query.error = "Catalog unavailable";
    const failed = render(<DiamondForm productId="failed" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Catalog unavailable");
    failed.unmount();

    mocks.query.error = undefined;
    mocks.enabled = false;
    render(<DiamondForm />);
    expect(screen.getByText("Admin catalog is unavailable.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create diamond" })).toBeDisabled();
  });
});
