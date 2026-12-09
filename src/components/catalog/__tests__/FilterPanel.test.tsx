import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FilterPanel } from "@/components/catalog/FilterPanel";

const mocks = vi.hoisted(() => ({
  update: vi.fn(),
  clearAll: vi.fn(),
  listing: {
    query: {} as Record<string, unknown>,
    isPending: false,
    totalItems: 0,
    update: vi.fn(),
    clearAll: vi.fn(),
  },
}));

vi.mock("@/components/catalog/ListingState", () => ({
  useListing: () => mocks.listing,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listing.query = {};
  mocks.listing.isPending = false;
  mocks.listing.totalItems = 0;
  mocks.listing.update = mocks.update;
  mocks.listing.clearAll = mocks.clearAll;
});

describe("FilterPanel", () => {
  it("toggles selected filters, resets them, and displays the mobile drawer state", async () => {
    mocks.listing.query = { color: ["D"], quickShip: true };
    mocks.listing.isPending = true;
    mocks.listing.totalItems = 1234;
    render(<FilterPanel />);

    expect(screen.getByRole("status")).toHaveTextContent("Updating diamonds…");
    const colourTrigger = screen.getByRole("button", { name: "Colour grade" });
    fireEvent.click(colourTrigger);

    const selectedColour = screen.getByRole("button", { name: "D" });
    expect(selectedColour).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(selectedColour);
    expect(mocks.update).toHaveBeenCalledWith({ color: undefined });

    fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
    const quickShip = screen.getByRole("button", { name: "Quick ship" });
    expect(quickShip).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(quickShip);
    expect(mocks.update).toHaveBeenCalledWith({ quickShip: undefined });
    fireEvent.click(screen.getByRole("button", { name: "With images" }));
    expect(mocks.update).toHaveBeenCalledWith({ withImage: true });

    fireEvent.click(screen.getByRole("button", { name: /Reset/ }));
    expect(mocks.clearAll).toHaveBeenCalledTimes(1);

    const openFilters = screen.getByRole("button", { name: /Filters/ });
    expect(openFilters).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(openFilters);
    const dialog = await screen.findByRole("dialog", { name: "Refine diamonds" });
    expect(within(dialog).getByText("2 active")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "View 1,234 diamonds" })).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "View 1,234 diamonds" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Refine diamonds" })).not.toBeInTheDocument());
  });

  it("validates range input ordering and converts carat and price values for the query", () => {
    mocks.listing.query = {
      minCarat: 0.25,
      maxCarat: 1.75,
      minPrice: 150000,
      maxPrice: 300000,
    };
    render(<FilterPanel />);

    const caratMinimum = screen.getByLabelText("Min (ct)");
    const caratMaximum = screen.getByLabelText("Max (ct)");
    fireEvent.change(caratMinimum, { target: { value: "2" } });
    fireEvent.change(caratMaximum, { target: { value: "1" } });
    fireEvent.submit(caratMinimum.closest("form")!);
    expect(screen.getByRole("alert")).toHaveTextContent("Maximum must be greater than or equal to minimum.");
    expect(mocks.update).not.toHaveBeenCalled();

    fireEvent.change(caratMinimum, { target: { value: "0.3" } });
    fireEvent.change(caratMaximum, { target: { value: "1.2" } });
    fireEvent.submit(caratMinimum.closest("form")!);
    expect(mocks.update).toHaveBeenCalledWith({ minCarat: 0.3, maxCarat: 1.2 });

    fireEvent.change(screen.getByLabelText("Min ($)"), { target: { value: "1250" } });
    fireEvent.change(screen.getByLabelText("Max ($)"), { target: { value: "2500" } });
    const priceMinimum = screen.getByLabelText("Min ($)");
    fireEvent.submit(priceMinimum.closest("form")!);
    expect(mocks.update).toHaveBeenCalledWith({ minPrice: 125000, maxPrice: 250000 });
  });

  it("applies advanced multi-select filters and exposes their formatted labels", () => {
    mocks.listing.query = { lab: ["IGI"], cut: ["VERY_GOOD"], quickShip: false };
    render(<FilterPanel />);

    fireEvent.click(screen.getByRole("button", { name: "Advanced filters" }));
    const cutGroup = within(screen.getByText("Cut grade").parentElement!);
    expect(cutGroup.getByRole("button", { name: "Very Good" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Gia" }));
    expect(mocks.update).toHaveBeenCalledWith({ lab: ["IGI", "GIA"] });
    fireEvent.click(screen.getByRole("button", { name: "Ideal" }));
    expect(mocks.update).toHaveBeenCalledWith({ cut: ["VERY_GOOD", "IDEAL"] });
    expect(screen.getByText("Certification laboratory")).toBeInTheDocument();
    expect(screen.getByText("Fluorescence")).toBeInTheDocument();
  });

  it("updates both range sliders and clears endpoints at their boundary values", () => {
    mocks.listing.query = { minCarat: 0.25, maxCarat: 1.75 };
    render(<FilterPanel />);

    const minimumSlider = screen.getByRole("slider", { name: "Minimum carat weight" });
    fireEvent.focus(minimumSlider);
    fireEvent.pointerDown(minimumSlider);
    fireEvent.change(minimumSlider, { target: { value: "0" } });
    expect(screen.getByLabelText("Min (ct)")).toHaveValue(null);

    const maximumSlider = screen.getByRole("slider", { name: "Maximum carat weight" });
    fireEvent.focus(maximumSlider);
    fireEvent.change(maximumSlider, { target: { value: "10" } });
    expect(screen.getByLabelText("Max (ct)")).toHaveValue(null);
    fireEvent.submit(screen.getByLabelText("Min (ct)").closest("form")!);
    expect(mocks.update).toHaveBeenCalledWith({ minCarat: undefined, maxCarat: undefined });
  });
});
