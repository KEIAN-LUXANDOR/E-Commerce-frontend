import { afterEach, describe, expect, it } from "vitest";
import { gstIncludedPaise, mailtoUrl, site, telUrl, whatsappUrl } from "@/lib/site";

const originalPhone = site.phone;
const originalWhatsapp = site.whatsapp;

afterEach(() => {
  site.phone = originalPhone;
  site.whatsapp = originalWhatsapp;
});

describe("site utilities", () => {
  it("calculates included GST and rejects invalid totals", () => {
    expect(gstIncludedPaise(10300)).toBe(300);
    expect(gstIncludedPaise(-1)).toBe(0);
  });

  it("creates encoded contact links from configured details", () => {
    site.phone = "+1 202 555 0100";
    site.whatsapp = "+1 (202) 555-0100";
    expect(telUrl()).toBe("tel:+12025550100");
    expect(whatsappUrl("Hello there")).toContain("text=Hello%20there");
    expect(mailtoUrl("Order help")).toContain("subject=Order%20help");
  });
});
