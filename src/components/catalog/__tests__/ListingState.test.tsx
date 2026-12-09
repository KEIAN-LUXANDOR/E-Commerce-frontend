import { act, render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ListingEmptyProps, ListingProvider, ListingResults, ListingState, useListing } from "@/components/catalog/ListingState";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ListingState", () => {
  it("uses safe defaults outside the provider and builds fixed-origin listing URLs", () => {
    const { result } = renderHook(() => useListing());
    expect(result.current.query).toEqual({});
    expect(result.current.basePath).toBe("/diamonds");
    expect(result.current.originHref("NATURAL")).toBe("/diamonds/natural");

    const wrapper = ({ children }: { children: ReactNode }) => (
      <ListingProvider
        query={{ q: "round", shape: ["OVAL"], page: 4, origin: "NATURAL" }}
        basePath="/diamonds/natural"
        fixedOrigin="NATURAL"
      >
        {children}
      </ListingProvider>
    );
    const listing = renderHook(() => useListing(), { wrapper });

    act(() => listing.result.current.update({ color: ["D"], page: 9 }));
    expect(mocks.push).toHaveBeenCalledWith(
      "/diamonds/natural?q=round&shape=oval&color=D",
      { scroll: false },
    );
    expect(listing.result.current.originHref("LAB_GROWN")).toBe(
      "/diamonds/lab-grown?q=round&shape=oval",
    );
    act(() => listing.result.current.clearAll());
    expect(mocks.push).toHaveBeenLastCalledWith("/diamonds/natural?q=round", { scroll: false });
  });

  it("preserves query on view changes and applies custom params/setters", () => {
    const setParam = vi.fn();
    const params = { campaign: "spring" };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ListingProvider
        query={{ shape: ["PEAR"], page: 2 }}
        view="grid"
        totalItems={42}
        total={100}
        params={params}
        setParam={setParam}
      >
        {children}
      </ListingProvider>
    );
    const { result } = renderHook(() => useListing(), { wrapper });

    expect(result.current.totalItems).toBe(42);
    expect(result.current.total).toBe(100);
    expect(result.current.params).toBe(params);
    act(() => result.current.setView("list"));
    expect(mocks.push).toHaveBeenCalledWith("/diamonds?shape=pear&page=3&view=list", { scroll: false });
    act(() => result.current.setParam?.("campaign", "winter"));
    expect(setParam).toHaveBeenCalledWith("campaign", "winter");
  });

  it("routes the default setParam through update and shows empty/error listing states", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ListingProvider query={{ q: "oval" }}>{children}</ListingProvider>
    );
    const { result } = renderHook(() => useListing(), { wrapper });
    act(() => result.current.setParam?.("quickShip", true));
    expect(mocks.push).toHaveBeenCalledWith("/diamonds?q=oval&quickShip=1", { scroll: false });

    const { rerender } = render(<ListingResults><span>Results</span></ListingResults>, { wrapper });
    expect(screen.getByText("Results").parentElement).toHaveAttribute("aria-busy", "false");
    rerender(<ListingState kind="empty" message="No matching stones." resetHref="/diamonds" />);
    expect(screen.getByRole("heading", { name: "No results found" })).toBeInTheDocument();
    expect(screen.getByText("No matching stones.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clear Filters" })).toHaveAttribute("href", "/diamonds");

    const errorProps: ListingEmptyProps = { kind: "error", message: "Catalog unavailable" };
    rerender(<ListingState {...errorProps} />);
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByText("Catalog unavailable")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Clear Filters" })).not.toBeInTheDocument();
  });
});
