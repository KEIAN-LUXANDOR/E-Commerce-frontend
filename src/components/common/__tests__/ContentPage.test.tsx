import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContentPage } from "@/components/common/ContentPage";

const mocks = vi.hoisted(() => ({ whatsappLink: vi.fn() }));

vi.mock("@/components/layout/Breadcrumbs", () => ({
  Breadcrumbs: ({ current }: { current: string }) => <nav aria-label="Breadcrumbs">{current}</nav>,
}));
vi.mock("@/lib/site", () => ({ whatsappLink: mocks.whatsappLink }));

beforeEach(() => mocks.whatsappLink.mockReturnValue("https://wa.me/100"));

describe("ContentPage", () => {
  it("renders optional heading details, hero, breadcrumbs, and help links", () => {
    render(
      <ContentPage
        eyebrow="POLICY"
        title="Shipping"
        intro="Careful insured delivery."
        updated="December 2026"
        crumbs={[{ name: "Home", href: "/" }]}
        hero={<p>Hero image</p>}
      >
        <p>Policy details</p>
      </ContentPage>,
    );
    expect(screen.getByText("POLICY")).toBeInTheDocument();
    expect(screen.getByText("Careful insured delivery.")).toBeInTheDocument();
    expect(screen.getByText("Last updated December 2026")).toBeInTheDocument();
    expect(screen.getByText("Hero image")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "WhatsApp us" })).toHaveAttribute("href", "https://wa.me/100");
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });

  it("omits optional sections and the aside when disabled or no contact URL exists", () => {
    mocks.whatsappLink.mockReturnValue("");
    render(
      <ContentPage title="Terms" aside={false}>
        <p>Terms text</p>
      </ContentPage>,
    );
    expect(screen.queryByText("Last updated")).not.toBeInTheDocument();
    expect(screen.queryByText("Still have a question?")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "WhatsApp us" })).not.toBeInTheDocument();
    expect(screen.getByText("Terms text")).toBeInTheDocument();
  });
});
