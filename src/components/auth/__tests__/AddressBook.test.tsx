import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AddressBook } from "@/components/auth/AddressBook";
import type { DeliveryAddress, DeliveryAddressRequest } from "@/lib/types/address";

const mocks = vi.hoisted(() => ({
  createAddress: vi.fn(),
  deleteAddress: vi.fn(),
  getAddresses: vi.fn(),
  setDefaultAddress: vi.fn(),
  updateAddress: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock("@/lib/api/addresses", () => ({
  createAddress: mocks.createAddress,
  deleteAddress: mocks.deleteAddress,
  getAddresses: mocks.getAddresses,
  setDefaultAddress: mocks.setDefaultAddress,
  updateAddress: mocks.updateAddress,
}));
vi.mock("@/lib/stores", () => ({ showToast: mocks.showToast }));
vi.mock("@/components/market/MarketProvider", () => ({
  useMarket: () => ({ countryCode: "GB" }),
}));
vi.mock("@/components/address/SlideDownPanel", () => ({
  SlideDownPanel: ({ open, children }: { open: boolean; children: import("react").ReactNode }) => open ? <div>{children}</div> : null,
}));
vi.mock("@/components/address/AddressEntryForm", () => ({
  AddressEntryForm: ({
    initialAddress,
    onSubmit,
    onCancel,
    submitLabel,
  }: {
    initialAddress: Partial<DeliveryAddressRequest>;
    onSubmit: (address: DeliveryAddressRequest) => Promise<void>;
    onCancel: () => void;
    submitLabel: string;
  }) => {
    const [errorMessage, setErrorMessage] = useState("");
    return (
      <div>
        <p data-testid="seed-name">{initialAddress.fullName || ""}</p>
        <p data-testid="seed-country">{initialAddress.countryCode || ""}</p>
        {errorMessage && <p role="alert">{errorMessage}</p>}
        <button onClick={() => void onSubmit({
          fullName: "Riya Shah",
          phone: "+919876543210",
          line1: "12 Market Road",
          line2: "",
          landmark: "",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "560001",
          countryCode: "IN",
          type: "HOME",
          makeDefault: false,
        }).catch((error: Error) => setErrorMessage(error.message))}>{submitLabel}</button>
        <button onClick={onCancel}>Cancel mocked form</button>
      </div>
    );
  },
}));

const address: DeliveryAddress = {
  id: "address-1",
  fullName: "Asha Shah",
  phone: "+919999999999",
  line1: "1 Old Street",
  line2: "Flat 2",
  landmark: "Station",
  city: "London",
  state: "London",
  pincode: "SW1A 1AA",
  countryCode: undefined,
  type: "HOME",
  defaultAddress: false,
};

const savedAddress: DeliveryAddressRequest = {
  fullName: "Riya Shah",
  phone: "+919876543210",
  line1: "12 Market Road",
  line2: "",
  landmark: "",
  city: "Mumbai",
  state: "Maharashtra",
  pincode: "560001",
  countryCode: "IN",
  type: "HOME",
  makeDefault: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getAddresses.mockResolvedValue([]);
  mocks.createAddress.mockResolvedValue({ ...address, ...savedAddress, id: "address-2", countryCode: null });
  mocks.updateAddress.mockResolvedValue({ ...address, fullName: "Riya Shah" });
  mocks.deleteAddress.mockResolvedValue(undefined);
  mocks.setDefaultAddress.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AddressBook", () => {
  it("loads an empty state and creates an address seeded for the selected market", async () => {
    render(<AddressBook />);
    expect(await screen.findByText("No saved addresses yet")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add your first address" }));
    expect(screen.getByTestId("seed-country")).toHaveTextContent("GB");
    fireEvent.click(screen.getByRole("button", { name: "Save address" }));

    await waitFor(() => expect(mocks.createAddress).toHaveBeenCalledWith(savedAddress));
    expect(await screen.findByRole("heading", { name: "Riya Shah" })).toBeInTheDocument();
    expect(screen.getAllByText("India").length).toBeGreaterThan(0);
    expect(mocks.showToast).toHaveBeenCalledWith("Address added successfully", { tone: "success" });
  });

  it("normalizes loaded addresses and supports defaulting, editing, and deleting", async () => {
    mocks.getAddresses.mockResolvedValueOnce([address]);
    render(<AddressBook />);

    expect(await screen.findByRole("heading", { name: "Asha Shah" })).toBeInTheDocument();
    expect(screen.getAllByText("India").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Make default" }));
    await waitFor(() => expect(mocks.setDefaultAddress).toHaveBeenCalledWith("address-1"));
    expect(await screen.findByText("Default")).toBeInTheDocument();
    expect(mocks.showToast).toHaveBeenCalledWith("Default address updated", { tone: "success" });

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByTestId("seed-name")).toHaveTextContent("Asha Shah");
    expect(screen.getByTestId("seed-country")).toHaveTextContent("IN");
    fireEvent.click(screen.getByRole("button", { name: "Update address" }));
    await waitFor(() => expect(mocks.updateAddress).toHaveBeenCalledWith("address-1", savedAddress));
    expect(await screen.findByRole("heading", { name: "Riya Shah" })).toBeInTheDocument();
    expect(mocks.showToast).toHaveBeenCalledWith("Address updated successfully", { tone: "success" });

    const confirm = vi.fn().mockReturnValue(true);
    vi.stubGlobal("confirm", confirm);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mocks.deleteAddress).toHaveBeenCalledWith("address-1"));
    expect(await screen.findByText("No saved addresses yet")).toBeInTheDocument();
    expect(mocks.showToast).toHaveBeenCalledWith("Address deleted", { tone: "success" });
  });

  it("surfaces load/delete/default failures and does not delete when confirmation is declined", async () => {
    mocks.getAddresses.mockRejectedValueOnce(new Error("network down"));
    const { unmount } = render(<AddressBook />);
    expect(await screen.findByText("No saved addresses yet")).toBeInTheDocument();
    expect(mocks.showToast).toHaveBeenCalledWith("Failed to load addresses", { tone: "error" });
    unmount();

    mocks.getAddresses.mockResolvedValueOnce([address]);
    mocks.setDefaultAddress.mockRejectedValueOnce(new Error("server down"));
    mocks.deleteAddress.mockRejectedValueOnce(new Error("server down"));
    const confirm = vi.fn().mockReturnValue(false);
    vi.stubGlobal("confirm", confirm);
    render(<AddressBook />);
    await screen.findByRole("heading", { name: "Asha Shah" });

    fireEvent.click(screen.getByRole("button", { name: "Make default" }));
    await waitFor(() => expect(mocks.showToast).toHaveBeenCalledWith("Failed to set default address", { tone: "error" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(confirm).toHaveBeenCalledWith("Are you sure you want to delete this address?");
    expect(mocks.deleteAddress).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mocks.showToast).toHaveBeenCalledWith("Failed to delete address", { tone: "error" }));
  });
});
