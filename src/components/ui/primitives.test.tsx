import { describe, expect, it } from "vitest";
import * as React from "react";
import { render, screen } from "@testing-library/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

describe("UI Primitives - Spec v3", () => {
  describe("Button Primitive", () => {
    it("generates correct classes for primary square luxury button", () => {
      const classes = buttonVariants({ variant: "primary", size: "md" });
      expect(classes).toContain("bg-[var(--brand-anchor)]");
      expect(classes).toContain("hover:bg-[var(--brand-accent-deep)]");
      expect(classes).toContain("tracking-[0.08em]");
      expect(classes).toContain("uppercase");
    });

    it("generates correct classes for secondary button", () => {
      const classes = buttonVariants({ variant: "secondary" });
      expect(classes).toContain("bg-white");
      expect(classes).toContain("border-[var(--color-line-dark)]");
    });

    it("renders button element with text content", () => {
      render(<Button variant="primary">Acquire Diamond</Button>);
      expect(screen.getByRole("button", { name: "Acquire Diamond" })).toBeInTheDocument();
    });

    it("renders loading spinner and disabled state when isLoading is true", () => {
      const { container } = render(<Button isLoading>Processing</Button>);
      expect(screen.getByRole("button", { name: "Processing" })).toBeDisabled();
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });
  });


  describe("Badge Primitive", () => {
    it("renders gemological grade badge variants", () => {
      const okClasses = badgeVariants({ variant: "ok" });
      expect(okClasses).toContain("text-[var(--color-ok)]");

      const certClasses = badgeVariants({ variant: "cert" });
      expect(certClasses).toContain("text-[var(--color-loupe)]");
    });

    it("renders bullet dot when withDot is true", () => {
      render(<Badge variant="ok" withDot>In Vault</Badge>);
      expect(screen.getByText("In Vault")).toHaveClass("rounded-full");
    });
  });


  describe("cn Utility", () => {
    it("merges tailwind classes without duplicate conflicts", () => {
      const result = cn("p-4 bg-white", "p-6", { "text-black": true, "opacity-50": false });
      expect(result).toBe("bg-white p-6 text-black");
    });
  });
});
