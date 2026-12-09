import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";

describe("AboutPage", () => {
  it("presents the atelier process, standards, and contact paths", () => {
    render(<AboutPage />);
    expect(screen.getByRole("heading", { name: /A diamond deserves/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore Diamonds" })).toHaveAttribute("href", "/diamonds/natural");
    expect(screen.getByRole("link", { name: "Arrange a Private Viewing" })).toHaveAttribute("href", "/contact");
    expect(screen.getByText("Independent Lab Certification")).toBeInTheDocument();
    expect(screen.getByText("Inspection Before Dispatch")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contact the Atelier" })).toHaveAttribute("href", "/contact");
  });
});
