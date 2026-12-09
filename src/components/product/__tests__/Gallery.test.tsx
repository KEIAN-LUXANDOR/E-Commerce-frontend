import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Gallery } from "@/components/product/Gallery";
import type { Media } from "@/lib/types/catalog";

vi.mock("@/components/product/ProductImage", () => ({
  ProductImage: ({ media, alt }: { media: Media; alt: string }) => (
    <img src={media.url ?? ""} alt={alt} />
  ),
}));
vi.mock("@/components/art/DiamondArt", () => ({
  DiamondArt: ({ title }: { title: string }) => <div>{title}</div>,
}));
vi.mock("@/components/product/Viewer360", () => ({
  Viewer360: ({ title }: { title: string }) => <div>{title}</div>,
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    open,
    title,
    onClose,
    children,
  }: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: React.ReactNode;
  }) => open ? (
    <div role="dialog" aria-label={title}>
      <button type="button" onClick={onClose}>Close gallery</button>
      {children}
    </div>
  ) : null,
}));

const media: Media[] = [
  { id: "photo-1", type: "IMAGE", alt: "Face-up photograph", url: "/diamond.webp" },
  { id: "video-1", type: "VIDEO", alt: "Diamond video", url: "/diamond.mp4", posterUrl: "/poster.webp" },
  { id: "spin-1", type: "SPIN_360", alt: "360-degree spin", frames: ["/frame.webp"] },
];

describe("Gallery", () => {
  it("zooms the photo on mouse movement and opens/closes the full-screen dialog", () => {
    const { container } = render(<Gallery media={media} shape="ROUND" name="Round diamond" />);
    expect(screen.getByRole("img", { name: "Face-up photograph" })).toHaveAttribute("src", "/diamond.webp");
    const zoomPane = container.querySelector("[class*='cursor-zoom-in']")!;
    vi.spyOn(zoomPane, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      right: 100,
      bottom: 100,
      width: 100,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.pointerMove(zoomPane, { pointerType: "mouse", clientX: 25, clientY: 75 });
    expect(zoomPane.firstElementChild).toHaveStyle({ transform: "scale(2)", transformOrigin: "25% 75%" });

    fireEvent.click(screen.getByRole("button", { name: "View full screen" }));
    expect(screen.getByRole("dialog", { name: "Round diamond" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close gallery" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("switches between video and 360-degree media", () => {
    const { container } = render(<Gallery media={media} shape="OVAL" name="Oval diamond" />);
    fireEvent.click(screen.getByRole("button", { name: "Diamond video" }));
    expect(container.querySelector("video")).toHaveAttribute("src", "/diamond.mp4");
    fireEvent.click(screen.getByRole("button", { name: "360-degree spin" }));
    expect(screen.getByText("Oval diamond, 360° view")).toBeInTheDocument();
  });
});
