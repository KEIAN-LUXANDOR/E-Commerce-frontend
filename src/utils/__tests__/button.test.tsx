import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";

describe("Button component", () => {
  it("renders accessible text and handles clicks", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Add to cart</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Add to cart" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("disables interaction while loading", () => {
    const onClick = vi.fn();
    render(<Button isLoading onClick={onClick}>Saving</Button>);
    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
