import { describe, expect, it } from "vitest";
import { isAvailable, mainVariant, productHref, productShape } from "@/lib/catalog/product";
import type { Product } from "@/lib/types/product";

const product: Product = {
  id: "p1",
  slug: "oval-stone",
  name: "Oval diamond",
  description: null,
  diamond: null,
  images: [],
  variants: [
    { id: "v1", sku: "OUT", name: "Out", pricePaise: 100, mrpPaise: null, inStock: false },
    { id: "v2", sku: "IN", name: "In", pricePaise: 200, mrpPaise: null, inStock: true },
  ],
};

describe("catalog product utilities", () => {
  it("uses the first available variant and reports stock", () => {
    expect(mainVariant(product)?.id).toBe("v2");
    expect(isAvailable(product)).toBe(true);
  });

  it("builds safe product links and guesses shape from the name", () => {
    expect(productHref("oval stone")).toBe("/diamond/oval%20stone");
    expect(productShape(product)).toBe("OVAL");
  });
});
