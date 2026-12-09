import { describe, expect, it } from "vitest";
import {
  compareAtPaise,
  diamondSubtitle,
  gradeLine,
  isAvailable,
  mainVariant,
  measurementsLine,
  originLine,
  plainSummary,
  pricePerCaratPaise,
  primaryVariant,
  productHref,
  productShape,
  shortTitle,
} from "@/lib/catalog/product";
import type { Product } from "@/lib/types/product";

const product: Product = {
  id: "diamond-1",
  slug: "oval-diamond",
  name: "Certified Oval Diamond",
  description: null,
  diamond: {
    origin: "NATURAL",
    shape: "OVAL",
    carat: 1.02,
    color: "F",
    clarity: "VS1",
    cut: "EXCELLENT",
    polish: "EXCELLENT",
    symmetry: "VERY_GOOD",
    fluorescence: "NONE",
    lab: "GIA",
    quickShip: true,
  },
  images: [],
  variants: [{
    id: "variant-1",
    sku: "OVAL-102",
    name: "One diamond",
    pricePaise: 480_000,
    mrpPaise: 500_000,
    inStock: true,
  }],
};

describe("diamond product details", () => {
  it("uses the certified grades and valid crossed-out price", () => {
    expect(shortTitle(product)).toBe("1.02 ct Oval");
    expect(gradeLine(product)).toContain("F colour");
    expect(compareAtPaise(product.variants[0])).toBe(500_000);
    expect(compareAtPaise({ ...product.variants[0], mrpPaise: 470_000 })).toBeNull();
  });

  it("formats product links, fallback titles, grades, descriptions, and prices", () => {
    const simple = {
      ...product,
      slug: "round stone/one",
      name: "Round stone",
      description: "A simple product description.",
      diamond: null,
      variants: [
        { ...product.variants[0], inStock: false },
        { ...product.variants[0], id: "variant-2", inStock: true, pricePaise: 300_000 },
      ],
    };

    expect(productHref(simple.slug)).toBe("/diamond/round%20stone%2Fone");
    expect(productShape(simple)).toBe("ROUND");
    expect(productShape({ name: "A Marquise cut", diamond: null })).toBe("MARQUISE");
    expect(shortTitle(simple)).toBe("Round stone");
    expect(gradeLine(simple)).toBe("");
    expect(originLine(simple)).toBe("");
    expect(plainSummary(simple)).toBe("A simple product description.");
    expect(mainVariant(simple)?.id).toBe("variant-2");
    expect(isAvailable(simple)).toBe(true);
    expect(pricePerCaratPaise(simple)).toBeNull();
    expect(primaryVariant(simple)?.id).toBe("variant-1");
    expect(primaryVariant(null)).toBeNull();
    expect(diamondSubtitle(null)).toBe("");
  });

  it("handles absent, out-of-stock, and incomplete diamond details", () => {
    const outOfStock = { ...product, variants: [{ ...product.variants[0], inStock: false }] };
    const noVariants = { ...product, variants: [] };
    const incomplete = {
      ...product,
      diamond: {
        ...product.diamond!,
        carat: 0,
        cut: null,
        lengthMm: null,
        widthMm: null,
        depthMm: null,
      },
    };

    expect(productShape({ name: "Fancy stone", diamond: null })).toBe("ROUND");
    expect(mainVariant(outOfStock)?.id).toBe("variant-1");
    expect(isAvailable(outOfStock)).toBe(false);
    expect(mainVariant(noVariants)).toBeUndefined();
    expect(compareAtPaise(undefined)).toBeNull();
    expect(pricePerCaratPaise(incomplete)).toBeNull();
    expect(measurementsLine(incomplete)).toBe("");
    expect(originLine(product)).toContain("Natural");
    expect(measurementsLine(product)).toBe("");
    expect(diamondSubtitle(product)).toContain("1.02 ct · F · VS1 · EXCELLENT · GIA");
  });

  it("formats measurements and returns a price per carat when details are valid", () => {
    const measured = {
      ...product,
      diamond: { ...product.diamond!, lengthMm: 7.84, widthMm: 5.62, depthMm: 3.48 },
    };

    expect(measurementsLine(measured)).toBe("7.84 × 5.62 × 3.48 mm");
    expect(pricePerCaratPaise(measured)).toBe(Math.round(480_000 / 1.02));
    expect(plainSummary(measured)).toContain("1.02 carat oval natural diamond");
  });
});
