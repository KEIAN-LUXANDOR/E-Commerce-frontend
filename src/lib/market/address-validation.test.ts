import { describe, expect, it } from "vitest";
import {
  getAddressCountryCode,
  getAddressCountryName,
  getCallingCode,
  getPostalCodeLabel,
  getPostalCodePlaceholder,
  normalisePhoneForCountry,
  validatePhoneForCountry,
  validatePostalCode,
} from "@/lib/market/address-validation";

describe("international address validation", () => {
  it("normalizes phone numbers for known, unknown, and explicit international codes", () => {
    expect(getCallingCode("gb")).toBe("44");
    expect(getCallingCode("unknown")).toBe("1");
    expect(normalisePhoneForCountry(" 020 7946 0958 ", "GB")).toBe("+442079460958");
    expect(normalisePhoneForCountry("+44 (0)20 7946-0958", "IN")).toBe("+4402079460958");
    expect(normalisePhoneForCountry(" -- ", "IN")).toBe("");
  });

  it("validates phone presence, E.164 length, and normalized local numbers", () => {
    expect(validatePhoneForCountry(" ", "IN")).toBe("Enter a telephone number.");
    expect(validatePhoneForCountry("9876543210", "IN")).toBeNull();
    expect(validatePhoneForCountry("+1 202 555 0142", "US")).toBeNull();
    expect(validatePhoneForCountry("123", "IN")).toMatch(/valid international phone number/);
    expect(validatePhoneForCountry(`+${"1".repeat(16)}`, "US")).toMatch(/valid international phone number/);
  });

  it("uses country-specific postal labels and placeholders", () => {
    expect(getPostalCodeLabel("us")).toBe("ZIP code");
    expect(getPostalCodeLabel("IN")).toBe("PIN code");
    expect(getPostalCodeLabel("GB")).toBe("Postcode");
    expect(getPostalCodeLabel("AE")).toBe("Postal code / PO Box");
    expect(getPostalCodeLabel("FR")).toBe("Postal code");
    expect(getPostalCodePlaceholder("US")).toContain("10001");
    expect(getPostalCodePlaceholder("CA")).toBe("M5V 3A8");
    expect(getPostalCodePlaceholder("GB")).toBe("SW1A 1AA");
    expect(getPostalCodePlaceholder("AU")).toBe("2000");
    expect(getPostalCodePlaceholder("AE")).toContain("PO Box");
    expect(getPostalCodePlaceholder("IN")).toBe("411001");
    expect(getPostalCodePlaceholder("FR")).toBe("Enter postal code");
  });

  it.each([
    ["US", "10001", true],
    ["US", "10001-1234", true],
    ["US", "1000", false],
    ["CA", "M5V 3A8", true],
    ["CA", "M5V3A8", true],
    ["CA", "123 456", false],
    ["GB", "SW1A 1AA", true],
    ["GB", "GIR 0AA", true],
    ["GB", "INVALID", false],
    ["AU", "2000", true],
    ["AU", "20000", false],
    ["AE", "PO Box 12345", true],
    ["AE", "DXB 1-2", true],
    ["IN", "395006", true],
    ["IN", "012345", false],
    ["FR", "75001", true],
    ["FR", "!", false],
  ])("validates %s postal code %s", (country, value, valid) => {
    const result = validatePostalCode(value, country);
    if (valid) expect(result).toBeNull();
    else expect(result).toMatch(/Enter a valid/);
  });

  it("normalizes postal input and names missing values using the country label", () => {
    expect(validatePostalCode(" sw1a   1aa ", "GB")).toBeNull();
    expect(validatePostalCode("", "US")).toBe("Enter a zip code.");
    expect(validatePostalCode("  ", "IN")).toBe("Enter a pin code.");
  });

  it("normalizes address country codes and falls back to India", () => {
    expect(getAddressCountryCode("gb")).toBe("GB");
    expect(getAddressCountryCode("")).toBe("IN");
    expect(getAddressCountryCode(null)).toBe("IN");
    expect(getAddressCountryName("IN")).toBe("India");
    expect(getAddressCountryName(null)).toBe("India");
  });
});
