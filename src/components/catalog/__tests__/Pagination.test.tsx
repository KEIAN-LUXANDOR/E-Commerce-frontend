import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Pagination } from "@/components/catalog/Pagination";

describe("Pagination", () => {
  it("shows a compact page range with previous and next links preserving search state", () => {
    render(
      <Pagination
        basePath="/diamonds"
        query={{ page: 4, shape: ["OVAL"], color: ["D"], origin: "NATURAL" }}
        view="list"
        totalPages={10}
        includeOrigin
      />,
    );

    expect(screen.getByRole("navigation", { name: "Pages" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "5" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/diamonds?origin=natural&shape=oval&color=D&page=4&view=list",
    );
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
      "/diamonds?origin=natural&shape=oval&color=D&page=6&view=list",
    );
    expect(screen.getAllByText("…")).toHaveLength(2);
  });

  it("omits unavailable navigation directions and renders nothing for one page", () => {
    const { rerender } = render(
      <Pagination basePath="/diamonds" query={{ page: 0 }} view="grid" totalPages={3} />,
    );
    expect(screen.queryByRole("link", { name: "Previous page" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next page" })).toBeInTheDocument();

    rerender(<Pagination basePath="/diamonds" query={{ page: 2 }} view="grid" totalPages={3} />);
    expect(screen.getByRole("link", { name: "Previous page" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Next page" })).not.toBeInTheDocument();

    rerender(<Pagination basePath="/diamonds" query={{ page: 0 }} view="grid" totalPages={1} />);
    expect(screen.queryByRole("navigation", { name: "Pages" })).not.toBeInTheDocument();
  });
});
