import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AddressBlock } from "@/components/orders/OrderBits";
import { shippingAddress } from "./fixtures";

describe("AddressBlock", () => {
  it("shows delivery and contact details, including optional address fields", () => {
    render(<AddressBlock address={shippingAddress} />);
    expect(screen.getByText("Riya Shah")).toBeInTheDocument();
    expect(screen.getByText("12 Ring Road")).toBeInTheDocument();
    expect(screen.getByText("Flat 4")).toBeInTheDocument();
    expect(screen.getByText("Near City Centre")).toBeInTheDocument();
    expect(screen.getByText("Surat, Gujarat 395006")).toBeInTheDocument();
    expect(screen.getByText("India")).toBeInTheDocument();
    expect(screen.getByText("+91 98765 43210")).toBeInTheDocument();
  });

  it("omits missing optional fields and defaults the country to India", () => {
    const { container } = render(
      <AddressBlock address={{ ...shippingAddress, line2: null, landmark: null, countryCode: null }} />,
    );
    expect(screen.queryByText("Flat 4")).not.toBeInTheDocument();
    expect(screen.queryByText("Near City Centre")).not.toBeInTheDocument();
    expect(screen.getByText("India")).toBeInTheDocument();
    expect(container).toHaveTextContent("Secure");
  });
});
