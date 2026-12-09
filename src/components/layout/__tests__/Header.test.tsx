import { fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "@/components/layout/Header";

const mocks = vi.hoisted(() => ({
  cartCount: 0,
  setMiniCartOpen: vi.fn(),
}));

vi.mock("next/image", () => ({
  default: ({ alt, src, ...props }: { alt: string; src: string }) => <img src={src} alt={alt} {...props} />,
}));
vi.mock("next/link", () => ({
  default: ({ href, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    />
  ),
}));
vi.mock("@/components/layout/AccountLink", () => ({
  AccountLink: ({ mobile }: { mobile?: boolean }) => <a href="/account">{mobile ? "Mobile account" : "Account"}</a>,
}));
vi.mock("@/components/market/MarketSelector", () => ({
  MarketSelector: ({ compact }: { compact?: boolean }) => <span>{compact ? "Compact market" : "Market"}</span>,
}));
vi.mock("@/lib/shop/cart", () => ({ useCartCount: () => mocks.cartCount }));
vi.mock("@/lib/stores", () => ({ setMiniCartOpen: mocks.setMiniCartOpen }));

beforeEach(() => {
  mocks.cartCount = 0;
  mocks.setMiniCartOpen.mockReset();
});

describe("Header", () => {
  it("changes on scroll, renders cart count, and opens the mini-cart", () => {
    mocks.cartCount = 3;
    const { container } = render(<Header />);
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("bg-sand");
    expect(screen.getByText("3")).toBeInTheDocument();

    Object.defineProperty(window, "scrollY", { configurable: true, value: 30 });
    fireEvent.scroll(window);
    expect(header).toHaveClass("bg-white");
    fireEvent.click(screen.getByRole("button", { name: "Cart" }));
    expect(mocks.setMiniCartOpen).toHaveBeenCalledWith(true);
    expect(container.querySelector('a[href="/search"]')).toBeInTheDocument();
  });

  it("opens and closes mobile navigation by close button, backdrop, route, and history", () => {
    render(<Header />);
    const menuButton = screen.getByRole("button", { name: "Open navigation menu" });
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Mobile navigation" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close navigation menu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(menuButton);
    fireEvent.click(screen.getByRole("link", { name: "Natural Diamonds" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(menuButton);
    const backdrop = screen.getByRole("dialog").firstElementChild!;
    fireEvent.click(backdrop);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(menuButton);
    fireEvent(window, new Event("popstate"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
