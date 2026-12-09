import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AddressEntryForm } from "@/components/address/AddressEntryForm";
import type { DeliveryAddressRequest } from "@/lib/types/address";

function fillValidIndianAddress() {
  fireEvent.change(screen.getByLabelText("Full name *"), { target: { value: "  Riya Shah  " } });
  fireEvent.change(screen.getByLabelText("Telephone *"), { target: { value: "9876543210" } });
  fireEvent.change(screen.getByLabelText("Address line 1 *"), { target: { value: "  12 Market Road  " } });
  fireEvent.change(screen.getByLabelText("Address line 2 (optional)"), { target: { value: " Apt 4 " } });
  fireEvent.change(screen.getByLabelText("Landmark (optional)"), { target: { value: "  City Mall " } });
  fireEvent.change(screen.getByLabelText("City / locality *"), { target: { value: " Mumbai " } });
  fireEvent.change(screen.getByLabelText("State / province *"), { target: { value: " Maharashtra " } });
  fireEvent.change(screen.getByLabelText("PIN code *"), { target: { value: "560001" } });
}

describe("AddressEntryForm", () => {
  it("reports all required and country-specific validation errors without submitting", async () => {
    const onSubmit = vi.fn<(_: DeliveryAddressRequest) => Promise<void>>();
    render(<AddressEntryForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Save address" }));

    expect(await screen.findByText("Enter the recipient's full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a telephone number.")).toBeInTheDocument();
    expect(screen.getByText("Enter the street address.")).toBeInTheDocument();
    expect(screen.getByText("Enter the city or locality.")).toBeInTheDocument();
    expect(screen.getByText("Enter the state, province or region.")).toBeInTheDocument();
    expect(screen.getByText("Enter a pin code.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Full name *"), { target: { value: "Riya Shah" } });
    expect(screen.queryByText("Enter the recipient's full name.")).not.toBeInTheDocument();
  });

  it("normalizes the saved address and respects optional/default fields", async () => {
    const onSubmit = vi.fn<(_: DeliveryAddressRequest) => Promise<void>>().mockResolvedValue(undefined);
    render(<AddressEntryForm onSubmit={onSubmit} onCancel={vi.fn()} />);
    fillValidIndianAddress();
    fireEvent.click(screen.getByLabelText("Make this my default address"));
    fireEvent.click(screen.getByRole("button", { name: "Save address" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith({
      fullName: "Riya Shah",
      phone: "+919876543210",
      line1: "12 Market Road",
      line2: "Apt 4",
      landmark: "City Mall",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "560001",
      countryCode: "IN",
      type: "HOME",
      makeDefault: true,
    });
  });

  it("filters countries, changes postal labels, reports save errors, and cancels", async () => {
    const onSubmit = vi.fn<(_: DeliveryAddressRequest) => Promise<void>>().mockRejectedValue(new Error("Address service unavailable"));
    const onCancel = vi.fn();
    render(<AddressEntryForm onSubmit={onSubmit} onCancel={onCancel} />);

    fireEvent.change(screen.getByLabelText("Search delivery countries"), { target: { value: "United States" } });
    expect(screen.getByRole("option", { name: "United States" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Delivery country"), { target: { value: "US" } });
    expect(screen.getByLabelText("ZIP code *")).toBeInTheDocument();
    expect(screen.queryByLabelText("Landmark (optional)")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Full name *"), { target: { value: "Riya Shah" } });
    fireEvent.change(screen.getByLabelText("Telephone *"), { target: { value: "2025550123" } });
    fireEvent.change(screen.getByLabelText("Address line 1 *"), { target: { value: "12 Market Road" } });
    fireEvent.change(screen.getByLabelText("City / locality *"), { target: { value: "New York" } });
    fireEvent.change(screen.getByLabelText("State / province *"), { target: { value: "NY" } });
    fireEvent.change(screen.getByLabelText("ZIP code *"), { target: { value: "10001" } });
    fireEvent.click(screen.getByRole("button", { name: "Save address" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Address service unavailable");
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ countryCode: "US", phone: "+12025550123" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
