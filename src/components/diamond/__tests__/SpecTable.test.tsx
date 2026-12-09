import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SpecTable } from "@/components/diamond/SpecTable";
import type { Product } from "@/lib/types/product";

const completeProduct: Product = {
  id: "diamond-1",
  slug: "round-diamond",
  name: "Round Diamond",
  description: null,
  diamond: {
    origin: "NATURAL",
    shape: "ROUND",
    carat: 1.25,
    color: "D",
    clarity: "VS1",
    cut: "EXCELLENT",
    polish: "EXCELLENT",
    symmetry: "VERY_GOOD",
    fluorescence: "NONE",
    lab: "GIA",
    quickShip: true,
    certificateNumber: "GIA-12345",
    verifyUrl: "https://gia.example/report",
    laserInscription: true,
    lengthMm: 7.1,
    widthMm: 7.0,
    depthMm: 4.3,
    lwRatio: 1.01,
    tablePct: 57,
    depthPct: 61,
    girdle: "Medium",
    culet: "None",
  },
  images: [],
  variants: [{
    id: "variant-1",
    sku: "KL-ROUND-1",
    name: "Round",
    pricePaise: 100000,
    mrpPaise: null,
    inStock: true,
  }],
};

describe("SpecTable", () => {
  it("shows grouped grading, proportions, stock, and certificate details", () => {
    render(<SpecTable product={completeProduct} />);
    expect(screen.getByText("1.25")).toBeInTheDocument();
    expect(screen.getAllByText("Excellent")).toHaveLength(2);
    expect(screen.getByRole("region", { name: "Finish" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Proportions" })).toBeInTheDocument();
    expect(screen.getByText("7.10 × 7.00 × 4.30 mm")).toBeInTheDocument();
    expect(screen.getByText("GIA-12345")).toBeInTheDocument();
    expect(screen.getByText("KL-ROUND-1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Verify this report on GIA/ })).toHaveAttribute(
      "href",
      "https://gia.example/report",
    );
    expect(screen.getByText("Report number on the girdle")).toBeInTheDocument();
  });

  it("handles absent diamond and optional report details", () => {
    const withoutDiamond = { ...completeProduct, diamond: null };
    const empty = render(<SpecTable product={withoutDiamond} />);
    expect(screen.getByText("Full grading details are available on request.")).toBeInTheDocument();
    empty.unmount();

    const { diamond, ...rest } = completeProduct;
    render(<SpecTable product={{ ...rest, diamond: { ...diamond!, lab: "IGI", cut: null, certificateNumber: null, verifyUrl: null, laserInscription: false, lengthMm: null, widthMm: null, depthMm: null, lwRatio: null, tablePct: null, depthPct: null, girdle: null, culet: null } }} />);
    expect(screen.getByText("Fancy shapes aren’t cut-graded")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Proportions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Verify this report/ })).not.toBeInTheDocument();
    expect(screen.getByText("International Gemological Institute")).toBeInTheDocument();
  });
});
