import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EducationHubPage from "@/app/education/page";

describe("EducationHubPage", () => {
  it("renders each 4Cs learning panel when its tab is selected", () => {
    render(<EducationHubPage />);
    expect(screen.getByRole("heading", { name: "Diamond Cut: The Architecture of Fire & Brilliance" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Color/ }));
    expect(screen.getByRole("heading", { name: "Diamond Color: The Absence of Tint" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Clarity/ }));
    expect(screen.getByRole("heading", { name: "Diamond Clarity: Nature’s Fingerprint" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Carat/ }));
    expect(screen.getByRole("heading", { name: "Carat Weight: Mass & Finger Spread" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Apply Knowledge/ })).toHaveAttribute("href", "/diamonds/natural");
  });
});
