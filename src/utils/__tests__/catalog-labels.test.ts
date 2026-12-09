import { describe, expect, it } from "vitest";
import {
  clarityMeaning,
  colorGroup,
  cutLabel,
  finishLabel,
  fluorescenceLabel,
  originFromSlug,
  originLabel,
  shapeLabel,
} from "@/lib/catalog/labels";

describe("catalog labels", () => {
  it("maps diamond grades to readable labels", () => {
    expect(shapeLabel("ROUND")).toBe("Round");
    expect(cutLabel(null)).toBe("Not graded");
    expect(clarityMeaning("VS1")).toBe("Very slightly included");
  });

  it("maps URL origin slugs and rejects unknown values", () => {
    expect(originFromSlug("lab-grown")).toBe("LAB_GROWN");
    expect(originFromSlug("unknown")).toBeUndefined();
    expect(originFromSlug(undefined)).toBeUndefined();
  });

  it("maps known grade labels and safely handles unknown values", () => {
    expect(shapeLabel("HEART")).toBe("Heart");
    expect(shapeLabel("UNKNOWN" as never)).toBe("UNKNOWN");
    expect(cutLabel("VERY_GOOD")).toBe("Very good");
    expect(cutLabel("UNKNOWN" as never)).toBe("UNKNOWN");
    expect(finishLabel("EXCELLENT")).toBe("Excellent");
    expect(fluorescenceLabel("VERY_STRONG")).toBe("Very strong");
    expect(originLabel("NATURAL")).toBe("Natural");
    expect(originLabel("UNKNOWN" as never)).toBe("UNKNOWN");
    expect(colorGroup("D")).toBe("Colourless");
    expect(colorGroup("UNKNOWN" as never)).toBe("");
    expect(clarityMeaning("FL")).toBe("Flawless");
    expect(clarityMeaning("UNKNOWN" as never)).toBe("");
  });
});
