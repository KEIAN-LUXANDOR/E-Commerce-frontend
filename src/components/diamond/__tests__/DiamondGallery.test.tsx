import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DiamondGallery } from "@/components/diamond/DiamondGallery";
import type { Product } from "@/lib/types/product";

vi.mock("next/image", () => ({
  default: ({ alt, src, ...props }: { alt: string; src: string }) => <img src={src} alt={alt} {...props} />,
}));

const product: Product = {
  id: "diamond-1",
  slug: "oval-diamond",
  name: "Oval Diamond",
  description: null,
  diamond: {
    origin: "NATURAL",
    shape: "OVAL",
    carat: 1,
    color: "D",
    clarity: "VS1",
    cut: null,
    polish: "EXCELLENT",
    symmetry: "EXCELLENT",
    fluorescence: "NONE",
    lab: "GIA",
    quickShip: true,
  },
  images: [
    { url: "/oval-1.webp", altText: "Oval face-up" },
    { url: "/oval-2.webp", altText: null },
  ],
  variants: [],
};

describe("DiamondGallery", () => {
  it("switches between product photographs and supplies an alt-text fallback", () => {
    render(<DiamondGallery product={product} />);
    expect(screen.getByRole("img", { name: "Oval face-up" })).toHaveAttribute("src", "/oval-1.webp");

    fireEvent.click(screen.getByRole("button", { name: "Photo 2" }));
    expect(screen.getByRole("img", { name: "Oval Diamond" })).toHaveAttribute("src", "/oval-2.webp");
    expect(screen.getByRole("button", { name: "Photo 2" })).toHaveAttribute("aria-pressed", "true");
  });

  it("offers face-up and profile drawings when there are no photos", () => {
    const noPhotos = { ...product, images: [] };
    render(<DiamondGallery product={noPhotos} />);
    expect(screen.getByRole("button", { name: "Drawing, face up" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Drawing, side view" })).toBeInTheDocument();
    expect(screen.getByText("Photos and video of this exact stone are available on request.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Drawing, side view" }));
    expect(screen.getByRole("button", { name: "Drawing, side view" })).toHaveAttribute("aria-pressed", "true");
  });
});
