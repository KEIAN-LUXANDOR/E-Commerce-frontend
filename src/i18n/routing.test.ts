import { describe, expect, it } from "vitest";
import { locales, routing } from "./routing";

describe("supported storefront locales", () => {
  it("contains exactly the nine approved locales with English as default", () => {
    expect(locales).toEqual(["en", "es", "fr", "de", "ar", "zh-CN", "ja", "pt-BR", "it"]);
    expect(routing.defaultLocale).toBe("en");
  });
});
