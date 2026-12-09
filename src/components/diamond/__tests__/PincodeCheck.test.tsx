import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PincodeCheck } from "@/components/diamond/PincodeCheck";

const mocks = vi.hoisted(() => ({
  market: {
    countryCode: "US",
    country: { code: "US", name: "United States" },
    hydrated: true,
  },
  isEnabled: vi.fn(() => true),
  checkPincode: vi.fn(),
}));

vi.mock("@/components/market/MarketProvider", () => ({
  useMarket: () => mocks.market,
}));
vi.mock("@/config/features", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/api/support", () => ({ checkPincode: mocks.checkPincode }));

beforeEach(() => {
  mocks.market = { countryCode: "US", country: { code: "US", name: "United States" }, hydrated: true };
  mocks.isEnabled.mockReturnValue(true);
  vi.clearAllMocks();
  mocks.checkPincode.mockReset();
});

describe("PincodeCheck", () => {
  it("waits for market hydration and uses the feature-off destination guidance", () => {
    mocks.market.hydrated = false;
    const { rerender } = render(<PincodeCheck />);
    expect(screen.getByText("Preparing delivery options…")).toBeInTheDocument();

    mocks.market.hydrated = true;
    mocks.isEnabled.mockReturnValue(false);
    rerender(<PincodeCheck />);
    expect(screen.getByText(/Delivery to United States/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check delivery" })).not.toBeInTheDocument();
  });

  it("validates the postal code and clears stale results when edited", async () => {
    mocks.checkPincode.mockResolvedValueOnce({
      pincode: "12345",
      serviceable: true,
      city: "Seattle",
      state: "Washington",
      minDays: 2,
      maxDays: 4,
    });
    render(<PincodeCheck />);
    const input = screen.getByLabelText("ZIP code");
    const form = screen.getByRole("button", { name: "Check delivery" }).closest("form")!;
    fireEvent.change(input, { target: { value: "bad" } });
    fireEvent.submit(form);
    expect(screen.getByText("Enter a valid zip code.")).toBeInTheDocument();
    expect(mocks.checkPincode).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "12345" } });
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.checkPincode).toHaveBeenCalledWith("12345", "US"));
    expect(await screen.findByText("Delivery is available to Seattle.")).toBeInTheDocument();
    expect(screen.getByText("2–4 working days after dispatch.")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "90210" } });
    expect(screen.queryByText("Delivery is available to Seattle.")).not.toBeInTheDocument();
    expect(screen.queryByText("Enter a valid zip code.")).not.toBeInTheDocument();
  });

  it("reports unavailable destinations and API errors", async () => {
    mocks.checkPincode
      .mockResolvedValueOnce({ pincode: "10001", serviceable: false, city: null, state: null, minDays: null, maxDays: null })
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockRejectedValueOnce("unknown");
    render(<PincodeCheck />);
    const input = screen.getByLabelText("ZIP code");
    const form = screen.getByRole("button", { name: "Check delivery" }).closest("form")!;

    fireEvent.change(input, { target: { value: "10001" } });
    fireEvent.submit(form);
    expect(await screen.findByText(/Delivery could not be confirmed/)).toBeInTheDocument();

    fireEvent.submit(form);
    expect(await screen.findByText("Service unavailable")).toBeInTheDocument();

    fireEvent.submit(form);
    expect(await screen.findByText("We couldn't verify delivery to this destination.")).toBeInTheDocument();
  });
});
