import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CertificateModal } from "@/components/diamond/CertificateModal";
import type { Product } from "@/lib/types/product";

const product: Product = {
  id: "diamond-1",
  slug: "pear-diamond",
  name: "Pear Diamond",
  description: null,
  diamond: {
    origin: "LAB_GROWN",
    shape: "PEAR",
    carat: 1.1,
    color: "F",
    clarity: "VS2",
    cut: null,
    polish: "VERY_GOOD",
    symmetry: "EXCELLENT",
    fluorescence: "FAINT",
    lab: "IGI",
    quickShip: false,
    certificateNumber: null,
    verifyUrl: "https://igi.example/report",
  },
  images: [],
  variants: [],
};

describe("CertificateModal", () => {
  it("renders fallback grading details and closes from its button or backdrop", () => {
    const onClose = vi.fn();
    const { container } = render(<CertificateModal product={product} onClose={onClose} />);
    expect(screen.getByRole("dialog", { name: "Certificate details" })).toBeInTheDocument();
    expect(screen.getByText("Not graded")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Verify this report with IGI" })).toHaveAttribute(
      "href",
      "https://igi.example/report",
    );
    fireEvent.mouseDown(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Close certificate" }));
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.mouseDown(container.firstElementChild!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("embeds a supplied certificate and returns nothing without diamond details", () => {
    const verified = {
      ...product,
      diamond: { ...product.diamond!, certificateNumber: "IGI-22", certificateUrl: "https://igi.example/IGI-22" },
    };
    render(<CertificateModal product={verified} onClose={vi.fn()} />);
    expect(screen.getByTitle("IGI certificate IGI-22")).toHaveAttribute("src", "https://igi.example/IGI-22");
    expect(screen.queryByRole("link", { name: /Verify this report/ })).not.toBeInTheDocument();

    const withoutDiamond = render(<CertificateModal product={{ ...product, diamond: null }} onClose={vi.fn()} />);
    expect(withoutDiamond.container.firstChild).toBeNull();
  });
});
