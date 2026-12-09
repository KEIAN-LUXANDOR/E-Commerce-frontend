import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FindYourDiamond, Reveal, SpotlightCard } from "@/components/home/HomeMotion";

class IntersectionObserverMock implements IntersectionObserver {
  static instances: IntersectionObserverMock[] = [];
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();
  readonly disconnect = vi.fn();
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: number[] = [];

  constructor(readonly callback: IntersectionObserverCallback) {
    IntersectionObserverMock.instances.push(this);
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

function intersectionEntry(isIntersecting: boolean): IntersectionObserverEntry {
  const rect = new DOMRect();
  return {
    isIntersecting,
    intersectionRatio: Number(isIntersecting),
    boundingClientRect: rect,
    intersectionRect: rect,
    rootBounds: null,
    target: document.body,
    time: 0,
  };
}

beforeEach(() => {
  IntersectionObserverMock.instances = [];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("home motion and discovery", () => {
  it("reveals content when observed and disconnects the observer", () => {
    vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
    const { unmount } = render(<Reveal delay={40} className="test-reveal">Visible copy</Reveal>);
    const reveal = screen.getByText("Visible copy");
    const observer = IntersectionObserverMock.instances[0];

    expect(reveal).toHaveAttribute("data-shown", "false");
    expect(reveal).toHaveStyle({ "--reveal-delay": "40ms" });
    expect(observer.observe).toHaveBeenCalledWith(reveal);

    act(() => observer.callback([intersectionEntry(false)], observer));
    expect(reveal).toHaveAttribute("data-shown", "false");
    act(() => observer.callback([intersectionEntry(true)], observer));
    expect(reveal).toHaveAttribute("data-shown", "true");
    expect(observer.disconnect).toHaveBeenCalled();

    unmount();
    expect(observer.disconnect).toHaveBeenCalledTimes(2);
  });

  it("uses the observer fallback, tracks pointer position, and switches discovery tabs", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(
      <>
        <Reveal>Fallback content</Reveal>
        <SpotlightCard><span>Spotlight</span></SpotlightCard>
        <FindYourDiamond />
      </>,
    );

    expect(screen.getByText("Fallback content")).toHaveAttribute("data-shown", "true");
    const spotlight = screen.getByText("Spotlight").parentElement;
    vi.spyOn(spotlight!, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 20, 100, 100));
    fireEvent.mouseMove(spotlight!, { clientX: 45, clientY: 70 });
    expect(spotlight).toHaveStyle({ "--spot-x": "35px", "--spot-y": "50px" });

    expect(screen.getByRole("link", { name: /Round/ })).toHaveAttribute("href", "/diamonds?shape=ROUND");
    fireEvent.click(screen.getByRole("tab", { name: "By size" }));
    expect(screen.getByRole("link", { name: /1 to 2 carats/ })).toHaveAttribute("href", "/diamonds?minCarat=1&maxCarat=1.99");
    fireEvent.click(screen.getByRole("tab", { name: "By budget" }));
    expect(screen.getByRole("tabpanel", { name: "By budget" })).toBeInTheDocument();
    expect(screen.getAllByRole("link").some((link) => link.getAttribute("href")?.startsWith("/diamonds?minPrice="))).toBe(true);
  });
});
