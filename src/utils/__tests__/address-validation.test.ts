import { describe, expect, it } from "vitest";
import { getCallingCode, getPostalCodeLabel, normalisePhoneForCountry, validatePhoneForCountry, validatePostalCode } from "@/lib/market/address-validation";

describe("address validation", () => {
  it("normalises phone numbers using the selected country", () => {
    expect(getCallingCode("GB")).toBe("44");
    expect(normalisePhoneForCountry("020 1234 5678", "GB")).toBe("+442012345678");
    expect(validatePhoneForCountry("", "GB")).toBe("Enter a telephone number.");
  });

  it("validates country-specific postal codes", () => {
    expect(getPostalCodeLabel("IN")).toBe("PIN code");
    expect(validatePostalCode("411001", "IN")).toBeNull();
    expect(validatePostalCode("000000", "IN")).not.toBeNull();
  });
});
