import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AddressSelector } from "@/components/checkout/address-selector";
import type { DeliveryAddress, DeliveryAddressRequest } from "@/lib/types/address";

const mocks = vi.hoisted(() => ({
  market: { countryCode: "CA" },
  request: {
    fullName: "Mira Stone",
    phone: "+14165550100",
    line1: "10 King Street",
    line2: "",
    landmark: "",
    city: "Toronto",
    state: "Ontario",
    pincode: "M5V3A8",
    countryCode: "GB",
    makeDefault: false,
  },
}));

vi.mock("@/components/market/MarketProvider", () => ({
  useMarket: () => mocks.market,
}));
vi.mock("@/components/address/SlideDownPanel", () => ({
  SlideDownPanel: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null,
}));
vi.mock("@/components/address/AddressEntryForm", () => ({
  AddressEntryForm: ({
    defaultCountryCode,
    submitLabel,
    onSubmit,
    onCancel,
  }: {
    defaultCountryCode: string;
    submitLabel: string;
    onSubmit: (address: DeliveryAddressRequest) => Promise<void>;
    onCancel: () => void;
  }) => (
    <div>
      <p>Form market: {defaultCountryCode}</p>
      <button type="button" onClick={() => void onSubmit(mocks.request)}>{submitLabel}</button>
      <button type="button" onClick={onCancel}>Cancel address</button>
    </div>
  ),
}));

const address: DeliveryAddress = {
  id: "address-1",
  fullName: "Mira Stone",
  phone: "+14165550100",
  line1: "10 King Street",
  line2: "Unit 4",
  city: "Toronto",
  state: "Ontario",
  pincode: "M5V3A8",
  defaultAddress: true,
};

describe("AddressSelector", () => {
  it("opens the new-address form when no saved addresses exist and selects the saved response", async () => {
    const saved = { ...address, id: "created", countryCode: "AU" };
    const onNewAddress = vi.fn().mockResolvedValue(saved);
    const onSelect = vi.fn();
    render(
      <AddressSelector
        savedAddresses={[]}
        selectedId={null}
        onSelect={onSelect}
        onNewAddress={onNewAddress}
      />,
    );
    expect(screen.getByText("Form market: CA")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save and use this address" }));
    expect(onNewAddress).toHaveBeenCalledWith(mocks.request);
    await screen.findByRole("button", { name: /Add a new delivery address/ });
    expect(onSelect).toHaveBeenCalledWith({ ...saved, countryCode: "AU" });
  });

  it("selects saved addresses with the legacy country fallback and toggles/cancels the form", () => {
    const onSelect = vi.fn();
    render(
      <AddressSelector
        savedAddresses={[address]}
        selectedId={address.id}
        onSelect={onSelect}
        onNewAddress={vi.fn()}
      />,
    );
    expect(screen.getByText("Default address")).toBeInTheDocument();
    const card = screen.getByRole("button", { name: /Mira Stone/ });
    expect(card).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(card);
    expect(onSelect).toHaveBeenCalledWith({ ...address, countryCode: "IN" });

    fireEvent.click(screen.getByRole("button", { name: /Add a new delivery address/ }));
    expect(screen.getByText("Form market: CA")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel address" }));
    expect(screen.queryByText("Form market: CA")).not.toBeInTheDocument();
  });

  it("uses the current market when both saved and submitted country codes are missing", async () => {
    mocks.request.countryCode = "";
    const onSelect = vi.fn();
    render(
      <AddressSelector
        savedAddresses={[]}
        selectedId={null}
        onSelect={onSelect}
        onNewAddress={vi.fn().mockResolvedValue({ ...address, countryCode: null })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save and use this address" }));
    await screen.findByRole("button", { name: /Add a new delivery address/ });
    expect(onSelect).toHaveBeenCalledWith({ ...address, countryCode: "CA" });
    mocks.request.countryCode = "GB";
  });
});
