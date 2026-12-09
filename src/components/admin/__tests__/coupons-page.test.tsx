import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminCouponsPage from "@/app/admin/coupons/page";
import type { Coupon } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  enabled: true,
  createCoupon: vi.fn(),
  deleteCoupon: vi.fn(),
  listCoupons: vi.fn(),
  updateCoupon: vi.fn(),
  query: {
    data: [] as Coupon[],
    loading: false,
    error: undefined as string | undefined,
    reload: vi.fn(),
  },
}));

vi.mock("@/config/features", () => ({
  isEnabled: () => mocks.enabled,
}));
vi.mock("@/lib/api/admin", () => ({
  createCoupon: mocks.createCoupon,
  deleteCoupon: mocks.deleteCoupon,
  listCoupons: mocks.listCoupons,
  updateCoupon: mocks.updateCoupon,
}));
vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title, action }: { title: string; action?: React.ReactNode }) => (
    <header><h1>{title}</h1>{action}</header>
  ),
  AdminTable: ({ children }: { children: React.ReactNode }) => <table>{children}</table>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <div aria-label="Loading" />,
  NotConnected: () => <p>Coupon service is unavailable.</p>,
  useAdminQuery: () => mocks.query,
}));

const coupon: Coupon = {
  id: "coupon-1",
  code: "SPRING10",
  description: "Spring offer",
  type: "PERCENT",
  value: 10,
  minOrderPaise: 5000,
  maxDiscountPaise: 2000,
  startsAt: "2026-11-01T00:00:00Z",
  endsAt: "2026-12-01T00:00:00Z",
  usageLimit: 100,
  usedCount: 7,
  active: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.enabled = true;
  mocks.query.data = [];
  mocks.query.loading = false;
  mocks.query.error = undefined;
  mocks.createCoupon.mockResolvedValue(coupon);
  mocks.deleteCoupon.mockResolvedValue(undefined);
  mocks.updateCoupon.mockResolvedValue(coupon);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AdminCouponsPage", () => {
  it("shows loading, empty, query-error, and disabled-feature states", () => {
    mocks.query.loading = true;
    const loading = render(<AdminCouponsPage />);
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
    loading.unmount();

    mocks.query.loading = false;
    const empty = render(<AdminCouponsPage />);
    expect(screen.getByText("No coupons created.")).toBeInTheDocument();
    empty.unmount();

    mocks.query.error = "Coupon list failed";
    const failed = render(<AdminCouponsPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Coupon list failed");
    failed.unmount();

    mocks.query.error = undefined;
    mocks.enabled = false;
    render(<AdminCouponsPage />);
    expect(screen.getByText("Coupon service is unavailable.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New coupon" })).toBeDisabled();
  });

  it("creates a percent coupon with normalized code and converted limits", async () => {
    render(<AdminCouponsPage />);
    fireEvent.click(screen.getByRole("button", { name: "New coupon" }));

    fireEvent.change(screen.getByLabelText("Code"), { target: { value: " spring10 " } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "  Spring offer  " } });
    fireEvent.change(screen.getByLabelText("Discount (%)"), { target: { value: "15" } });
    fireEvent.change(screen.getByLabelText("Minimum order ($)"), { target: { value: "50.25" } });
    fireEvent.change(screen.getByLabelText("Maximum discount ($, optional)"), { target: { value: "20" } });
    fireEvent.change(screen.getByLabelText("Starts on"), { target: { value: "2026-12-01T10:00" } });
    fireEvent.change(screen.getByLabelText("Ends on (optional)"), { target: { value: "2027-01-01T10:00" } });
    fireEvent.change(screen.getByLabelText("Usage limit (optional)"), { target: { value: "100" } });
    fireEvent.submit(screen.getByRole("button", { name: "Create coupon" }).closest("form")!);

    await waitFor(() => expect(mocks.createCoupon).toHaveBeenCalledWith({
      code: "SPRING10",
      description: "Spring offer",
      type: "PERCENT",
      value: 15,
      minOrderPaise: 5025,
      maxDiscountPaise: 2000,
      startsAt: new Date("2026-12-01T10:00").toISOString(),
      endsAt: new Date("2027-01-01T10:00").toISOString(),
      usageLimit: 100,
      active: true,
    }));
    expect(mocks.query.reload).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Create coupon" })).not.toBeInTheDocument();
  });

  it("converts flat discounts and handles create failures", async () => {
    mocks.createCoupon.mockResolvedValueOnce(coupon);
    render(<AdminCouponsPage />);
    fireEvent.click(screen.getByRole("button", { name: "New coupon" }));
    fireEvent.change(screen.getByLabelText("Code"), { target: { value: "FLAT12" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Flat discount" } });
    fireEvent.change(screen.getByLabelText("Discount type"), { target: { value: "FLAT" } });
    fireEvent.change(screen.getByLabelText("Discount ($)"), { target: { value: "12.34" } });
    fireEvent.change(screen.getByLabelText("Starts on"), { target: { value: "2026-12-01T10:00" } });
    fireEvent.submit(screen.getByRole("button", { name: "Create coupon" }).closest("form")!);

    await waitFor(() => expect(mocks.createCoupon).toHaveBeenCalledWith(expect.objectContaining({
      code: "FLAT12",
      type: "FLAT",
      value: 1234,
      minOrderPaise: 0,
      maxDiscountPaise: null,
      endsAt: null,
      usageLimit: null,
    })));

    fireEvent.click(screen.getByRole("button", { name: "New coupon" }));
    fireEvent.change(screen.getByLabelText("Code"), { target: { value: "BROKEN" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Broken coupon" } });
    fireEvent.change(screen.getByLabelText("Starts on"), { target: { value: "2026-12-01T10:00" } });
    mocks.createCoupon.mockRejectedValueOnce(new Error("Coupon already exists"));
    fireEvent.submit(screen.getByRole("button", { name: "Create coupon" }).closest("form")!);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Coupon already exists"));
  });

  it("toggles active status and requires confirmation before deleting", async () => {
    mocks.query.data = [coupon];
    render(<AdminCouponsPage />);
    expect(screen.getByText("SPRING10")).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
    expect(screen.getByText("7 / 100")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    await waitFor(() => expect(mocks.updateCoupon).toHaveBeenCalledWith(
      "coupon-1",
      expect.objectContaining({ code: "SPRING10", active: false }),
    ));
    expect(mocks.query.reload).toHaveBeenCalledTimes(1);

    const confirm = vi.fn().mockReturnValue(false);
    vi.stubGlobal("confirm", confirm);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(confirm).toHaveBeenCalledWith("Delete coupon SPRING10?");
    expect(mocks.deleteCoupon).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mocks.deleteCoupon).toHaveBeenCalledWith("coupon-1"));
    expect(mocks.query.reload).toHaveBeenCalledTimes(2);
  });

  it("shows toggle and delete request failures", async () => {
    mocks.query.data = [coupon];
    mocks.updateCoupon.mockRejectedValueOnce(new Error("Could not deactivate"));
    mocks.deleteCoupon.mockRejectedValueOnce(new Error("Could not delete"));
    vi.stubGlobal("confirm", vi.fn().mockReturnValue(true));
    render(<AdminCouponsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not deactivate"));

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not delete"));
  });
});
