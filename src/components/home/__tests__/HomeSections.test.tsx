import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ChooseBySize,
  ClientReviews,
  CuratedPills,
  FourCs,
  GemologistConciergeBand,
  GradesMadeSimple,
  HomeFAQ,
  HowItWorks,
  Journey,
  OriginCompare,
  POPULAR_CURATIONS,
  ShopByShape,
  ShowroomBand,
  StatStrip,
} from "@/components/home/HomeSections";

describe("home content sections", () => {
  it("renders the home discovery, education, trust, and concierge sections", () => {
    render(
      <>
        <CuratedPills />
        <StatStrip />
        <ShopByShape />
        <OriginCompare naturalHref="/natural" labHref="/lab" />
        <ChooseBySize />
        <HowItWorks />
        <GradesMadeSimple />
        <HomeFAQ />
        <FourCs />
        <Journey />
        <ClientReviews />
        <GemologistConciergeBand />
        <ShowroomBand />
      </>,
    );

    expect(POPULAR_CURATIONS).toHaveLength(6);
    expect(screen.getByRole("region", { name: "Curated diamond shortcuts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Choose your shape" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Choose by size" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Understanding The 4Cs" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Shop Natural" })).toHaveAttribute("href", "/natural");
    expect(screen.getByRole("link", { name: "Shop Lab-Grown" })).toHaveAttribute("href", "/lab");
    expect(screen.getAllByRole("link", { name: "Book a Consultation" })).toHaveLength(2);
    expect(screen.getAllByText("GIA & IGI Certified").length).toBeGreaterThan(0);
    expect(screen.getByText("Rohan & Meera M.")).toBeInTheDocument();
  });

  it("opens a home FAQ answer and exposes the buying guide links", () => {
    render(
      <>
        <HomeFAQ />
        <HowItWorks />
        <GradesMadeSimple />
      </>,
    );

    const summary = screen.getByText("What is the difference between natural and lab-grown diamonds?");
    fireEvent.click(summary);
    expect(summary.closest("details")).toHaveAttribute("open");
    expect(screen.getByText(/physically, chemically, and optically identical/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Read the guide" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Learn more →" })).toHaveLength(4);
  });
});
