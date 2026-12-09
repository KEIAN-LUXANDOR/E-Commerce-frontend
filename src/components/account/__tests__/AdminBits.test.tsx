import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AdminHeader,
  AdminTable,
  ErrorNote,
  Loading,
  NotConnected,
  Panel,
  StatCard,
  useAdminQuery,
} from "@/components/account/AdminBits";
import * as featureConfig from "@/config/features";
import { FeatureOffError } from "@/config/features";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("account admin building blocks", () => {
  it("renders headers, integration details, stats, panels, tables, loading, and errors", () => {
    render(
      <>
        <AdminHeader
          title="Orders"
          description="Manage recent orders"
          back={{ href: "/admin", label: "Dashboard" }}
          action={<button>Export</button>}
        />
        <NotConnected feature="adminOrders" endpoints={["GET /orders"]}>
          <p>Additional guidance</p>
        </NotConnected>
        <NotConnected feature="adminReturns" endpoints={["GET /returns", "POST /returns"]} />
        <StatCard label="Open" value="4" note="Need a response" href="/admin/open" />
        <StatCard label="Closed" value="8" />
        <Panel title="Summary" action={<button>Refresh</button>} className="summary-panel"><p>Panel content</p></Panel>
        <Panel><p>Untitled content</p></Panel>
        <AdminTable minWidth="60rem">
          <thead><tr><th>Order</th></tr></thead>
          <tbody><tr><td>KL-1001</td></tr></tbody>
        </AdminTable>
        <Loading />
        <ErrorNote message="Could not load orders" />
      </>,
    );

    expect(screen.getByRole("heading", { name: "Orders" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dashboard/ })).toHaveAttribute("href", "/admin");
    expect(screen.getByText("Additional guidance")).toBeInTheDocument();
    expect(screen.getByText("1 endpoint")).toBeInTheDocument();
    expect(screen.getByText("2 endpoints")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open/ })).toHaveAttribute("href", "/admin/open");
    expect(screen.getByText("Closed").parentElement).not.toHaveAttribute("href");
    expect(screen.getByRole("heading", { name: "Summary" })).toBeInTheDocument();
    expect(screen.getByText("Untitled content")).toBeInTheDocument();
    expect(screen.getByRole("table").style.minWidth).toBe("60rem");
    expect(screen.getByLabelText("Loading")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load orders");
  });

  it("loads and reloads data, reports failures, and respects disabled features", async () => {
    const load = vi.fn()
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce("ready");
    const { result } = renderHook(() => useAdminQuery("adminOrders", load, []));

    await waitFor(() => expect(result.current.error).toBe("Service unavailable"));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe("ready"));
    expect(load).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeUndefined();

    vi.spyOn(featureConfig, "isEnabled").mockReturnValue(false);
    const disabledLoad = vi.fn().mockResolvedValue("unused");
    const disabled = renderHook(() => useAdminQuery("adminOrders", disabledLoad, []));
    expect(disabled.result.current.off).toBe(true);
    expect(disabled.result.current.loading).toBe(false);
    expect(disabledLoad).not.toHaveBeenCalled();
  });

  it("ignores feature-off rejections and uses a generic message for non-Error failures", async () => {
    const featureOff = vi.fn().mockRejectedValue(new FeatureOffError("adminOrders"));
    const featureResult = renderHook(() => useAdminQuery("adminOrders", featureOff, []));
    await waitFor(() => expect(featureResult.result.current.loading).toBe(false));
    expect(featureResult.result.current.error).toBeUndefined();

    const failed = vi.fn().mockRejectedValue("untyped failure");
    const failureResult = renderHook(() => useAdminQuery("adminOrders", failed, []));
    await waitFor(() => expect(failureResult.result.current.error).toBe("Couldn’t load this."));
  });
});
