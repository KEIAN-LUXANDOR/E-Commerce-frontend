import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "@/components/ui/badge";

describe("Badge component", () => {
  it("renders badge content accessibly", () => {
    render(<Badge variant="cert">GIA certified</Badge>);
    expect(screen.getByText("GIA certified")).toBeInTheDocument();
  });

  it("shows a decorative dot when requested", () => {
    const { container } = render(<Badge variant="ok" withDot>In stock</Badge>);
    expect(screen.getByText("In stock")).toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });
});
