import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GradeScales } from "@/components/diamond/GradeScale";

describe("GradeScales", () => {
  it("pins the selected colour and clarity and explains their grade bands", () => {
    render(<GradeScales color="D" clarity="VS2" />);

    expect(screen.getAllByText("This one")).toHaveLength(2);
    expect(screen.getByText("Looks icy white, even next to other diamonds.")).toBeInTheDocument();
    expect(screen.getByText("Eye-clean: any marks need magnification to see.")).toBeInTheDocument();
    const selectedGrades = screen.getAllByRole("list").flatMap((list) =>
      within(list).getAllByRole("listitem").filter((item) => item.getAttribute("aria-current") === "true"),
    );
    expect(selectedGrades).toHaveLength(2);
    expect(selectedGrades.map((item) => item.textContent)).toEqual(expect.arrayContaining(["D (this diamond)", "VS2 (this diamond)"]));
  });

  it("describes warm colours, SI1, and included grades with their appropriate guidance", () => {
    render(<GradeScales color="K" clarity="I3" />);

    expect(screen.getByText("Shows a soft, warm tint that some people prefer.")).toBeInTheDocument();
    expect(screen.getByText("Some marks may be visible without magnification.")).toBeInTheDocument();
    expect(screen.getAllByText("Faint")).toHaveLength(1);
    expect(screen.getAllByText("Included").length).toBeGreaterThan(0);
  });
});
