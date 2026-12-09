import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Spinner } from "@/components/common/Spinner";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CurrentYear } from "@/components/layout/CurrentYear";

describe("small shared components", () => {
  it("renders a labeled spinner and the current year after hydration", async () => {
    render(
      <>
        <Spinner label="Saving" className="custom-spinner" />
        <CurrentYear />
      </>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Saving…");
    expect(screen.getByRole("status")).toHaveClass("custom-spinner");
    expect(await screen.findByText(String(new Date().getFullYear()))).toBeInTheDocument();
  });

  it("renders breadcrumb links and safely serializes structured data", () => {
    const { container } = render(
      <Breadcrumbs
        items={[{ name: "<Home", href: "/" }, { name: "Diamonds", href: "/diamonds" }]}
        current="Round"
      />,
    );

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("<Home");
    expect(screen.getByRole("link", { name: "<Home" })).toHaveAttribute("href", "/");
    expect(screen.getByText("Round")).toHaveAttribute("aria-current", "page");
    expect(container.querySelector("script")?.textContent).toContain("\\u003cHome");
  });
});
