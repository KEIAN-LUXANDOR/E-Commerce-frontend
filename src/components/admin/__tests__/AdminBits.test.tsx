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
} from "@/components/admin/AdminBits";
import * as featureConfig from "@/config/features";
import { FeatureOffError } from "@/config/features";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("admin building blocks", () => {
  it("renders headers, integration states, stats, panels, tables, loading, and errors", () => {
    render(
      <>
        <AdminHeader title="Orders" description="Manage orders" back={{ href: "/admin", label: "Dashboard" }} action={<button>Export</button>} />
        <NotConnected feature="adminOrders" endpoints={["GET /orders"]}><p>Setup notes</p></NotConnected>
        <NotConnected feature="adminReturns" endpoints={["GET /returns", "POST /returns"]} />
        <StatCard label="Open" value="4" note="Need review" href="/admin/open" />
        <StatCard label="Closed" value="8" />
        <Panel title="Summary" action={<button>Refresh</button>}><p>Panel content</p></Panel>
        <Panel><p>Plain panel</p></Panel>
        <AdminTable minWidth="60rem"><tbody><tr><td>KL1001</td></tr></tbody></AdminTable>
        <Loading />
        <ErrorNote message="Could not load data" />
      </>,
    );

    expect(screen.getByRole("heading", { name: "Orders" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dashboard/ })).toHaveAttribute("href", "/admin");
    expect(screen.getByText("Setup notes")).toBeInTheDocument();
    expect(screen.getByText("GET /orders")).toBeInTheDocument();
    expect(screen.getByText("POST /returns")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open/ })).toHaveAttribute("href", "/admin/open");
    expect(screen.getByRole("heading", { name: "Summary" })).toBeInTheDocument();
    expect(screen.getByText("Plain panel")).toBeInTheDocument();
    expect(screen.getByRole("table").style.minWidth).toBe("60rem");
    expect(screen.getByLabelText("Loading")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load data");
  });

  it("loads, reloads, handles feature-off errors, and skips disabled features", async () => {
    const load = vi.fn()
      .mockRejectedValueOnce(new Error("Unavailable"))
      .mockResolvedValueOnce("loaded");
    const { result } = renderHook(() => useAdminQuery("adminOrders", load, []));
    await waitFor(() => expect(result.current.error).toBe("Unavailable"));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe("loaded"));
    expect(load).toHaveBeenCalledTimes(2);

    const featureOff = vi.fn().mockRejectedValue(new FeatureOffError("adminOrders"));
    const offResult = renderHook(() => useAdminQuery("adminOrders", featureOff, []));
    await waitFor(() => expect(offResult.result.current.loading).toBe(false));
    expect(offResult.result.current.error).toBeUndefined();

    vi.spyOn(featureConfig, "isEnabled").mockReturnValue(false);
    const disabledLoad = vi.fn().mockResolvedValue("unused");
    const disabled = renderHook(() => useAdminQuery("adminOrders", disabledLoad, []));
    expect(disabled.result.current.off).toBe(true);
    expect(disabledLoad).not.toHaveBeenCalled();
  });
});
