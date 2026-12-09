import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import type { Banner } from "@/lib/types/catalog";

function banner(id: string, title: string): Banner {
  return {
    id,
    title,
    text: `${title} description`,
    ctaLabel: "Explore",
    ctaHref: `/diamonds?collection=${id}`,
    startsAt: "2026-01-01T00:00:00.000Z",
    endsAt: "2027-01-01T00:00:00.000Z",
  };
}

function setMotionPreference(matches: boolean) {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches })));
}

class IntersectionObserverMock implements IntersectionObserver {
  static callback: IntersectionObserverCallback;
  static instance: IntersectionObserverMock;
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();
  readonly disconnect = vi.fn();
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: number[] = [];

  constructor(callback: IntersectionObserverCallback) {
    IntersectionObserverMock.instance = this;
    IntersectionObserverMock.callback = callback;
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
  setMotionPreference(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("HeroCarousel", () => {
  it("renders nothing without banners and omits controls for one reduced-motion slide", () => {
    const { rerender } = render(<HeroCarousel banners={[]} />);
    expect(screen.queryByRole("region", { name: "Featured diamond collections" })).not.toBeInTheDocument();

    rerender(<HeroCarousel banners={[banner("first", "First collection")]} />);
    expect(screen.getByRole("heading", { name: "First collection" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "1 of 1" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next featured collection" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute("href", "/diamonds?collection=first");
    expect(document.querySelector("video")?.getAttribute("src")).toBeNull();
  });

  it("navigates slides in both directions and wraps at the ends", () => {
    render(<HeroCarousel banners={[banner("first", "First"), banner("second", "Second"), banner("third", "Third")]} />);

    fireEvent.click(screen.getByRole("button", { name: "Show collection 2: Second" }));
    expect(screen.getByRole("heading", { name: "Second" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show collection 2: Second" })).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: "Next featured collection" }));
    expect(screen.getByRole("heading", { name: "Third" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next featured collection" }));
    expect(screen.getByRole("heading", { name: "First" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous featured collection" }));
    expect(screen.getByRole("heading", { name: "Third" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "3 of 3" })).toBeInTheDocument();
  });

  it("loads the film after its delay, observes visibility, and keeps the poster until playback", () => {
    vi.useFakeTimers();
    setMotionPreference(false);
    vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });

    const { unmount } = render(<HeroCarousel banners={[banner("first", "First")]} />);
    const video = document.querySelector("video")!;
    expect(video.getAttribute("src")).toBeNull();

    act(() => vi.advanceTimersByTime(1200));
    expect(video.getAttribute("src")).toBe("/hero/loose-stone.mp4");
    expect(IntersectionObserverMock.callback).toBeDefined();
    expect(IntersectionObserverMock.instance.observe).toHaveBeenCalledWith(video);

    act(() => IntersectionObserverMock.callback([intersectionEntry(true)], IntersectionObserverMock.instance));
    expect(play).toHaveBeenCalled();
    act(() => IntersectionObserverMock.callback([intersectionEntry(false)], IntersectionObserverMock.instance));
    expect(pause).toHaveBeenCalled();

    fireEvent.playing(video);
    expect(document.querySelector('img[alt=""]')).toHaveClass("opacity-0");
    unmount();
    expect(IntersectionObserverMock.instance.disconnect).toHaveBeenCalled();
  });
});
