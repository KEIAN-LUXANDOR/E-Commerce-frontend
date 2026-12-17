import { describe, expect, it } from "vitest";
import { mergeMessages } from "./mergeMessages";

describe("mergeMessages", () => {
  it("applies locale overrides without discarding English fallback keys", () => {
    const merged = mergeMessages(
      { Navigation: { home: "Home", cart: "Cart" }, Customer: { Common: { save: "Save" } } },
      { Navigation: { home: "Accueil" } },
    );

    expect(merged).toEqual({
      Navigation: { home: "Accueil", cart: "Cart" },
      Customer: { Common: { save: "Save" } },
    });
  });

  it("preserves ICU-style interpolation placeholders", () => {
    const merged = mergeMessages(
      { Footer: { returnsTitle: "Returns within {days} days" } },
      { Footer: { returnsTitle: "Resi entro {days} giorni" } },
    );

    expect(merged.Footer).toEqual({ returnsTitle: "Resi entro {days} giorni" });
  });
});
