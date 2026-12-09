import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Viewer360 } from "@/components/product/Viewer360";
import type { Media } from "@/lib/types/catalog";

vi.mock("next/image", () => ({
  default: ({ alt, src, ...props }: { alt: string; src: string }) => <img src={src} alt={alt} {...props} />,
}));

describe("Viewer360", () => {
  it("rotates the illustration with keyboard and pointer input", () => {
    const media: Media = { id: "spin-1", type: "SPIN_360", alt: "Loose diamond" };
    const { getByRole } = render(<Viewer360 media={media} shape="ROUND" title="One carat diamond" />);
    const slider = getByRole("slider");

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider).toHaveAttribute("aria-valuenow", "10");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuetext", "0 degrees");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", "350");

    const setPointerCapture = vi.fn();
    slider.setPointerCapture = setPointerCapture;
    fireEvent.pointerDown(slider, { pointerId: 1, clientX: 0 });
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 16 });
    expect(slider).toHaveAttribute("aria-valuenow", "10");
    fireEvent.pointerUp(slider, { pointerId: 1 });
    expect(setPointerCapture).toHaveBeenCalledWith(1);
  });

  it("wraps through real frames and changes the selected image", () => {
    const media: Media = {
      id: "spin-2",
      type: "SPIN_360",
      alt: "Loose diamond",
      frames: ["/frame-1.webp", "/frame-2.webp", "/frame-3.webp"],
    };
    render(<Viewer360 media={media} shape="OVAL" title="Oval diamond" />);
    const slider = screen.getByRole("slider");
    expect(screen.getByRole("img", { name: "Oval diamond" })).toHaveAttribute("src", "/frame-1.webp");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(screen.getByRole("img", { name: "Oval diamond" })).toHaveAttribute("src", "/frame-3.webp");
    expect(slider).toHaveAttribute("aria-valuenow", "240");
  });
});
