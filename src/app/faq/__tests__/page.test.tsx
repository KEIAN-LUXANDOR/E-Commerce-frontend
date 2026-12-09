import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FaqPage from "@/app/faq/page";

describe("FaqPage", () => {
  it("filters by category and search and toggles answers", () => {
    render(<FaqPage />);
    const certificateQuestion = screen.getByRole("button", {
      name: "How do I independently verify a diamond's GIA or IGI certificate?",
    });
    expect(certificateQuestion).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(certificateQuestion);
    expect(certificateQuestion).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(screen.getByRole("button", { name: "Payment & Currency" }));
    expect(screen.getByText("What currency are prices in?")).toBeInTheDocument();
    expect(screen.queryByText("How do I independently verify a diamond's GIA or IGI certificate?")).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Search certification/), {
      target: { value: "bank wire" },
    });
    expect(screen.getByText("Can I pay via RTGS / NEFT bank wire for high-value diamonds?")).toBeInTheDocument();
    expect(screen.queryByText("What currency are prices in?")).not.toBeInTheDocument();
  });

  it("shows a clear empty-search state with a contact path", () => {
    render(<FaqPage />);
    fireEvent.change(screen.getByPlaceholderText(/Search certification/), {
      target: { value: "no matching gem topic" },
    });
    expect(screen.getByText("No matching questions found")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Contact Concierge" })).toHaveLength(2);
  });
});
