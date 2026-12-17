import { describe, expect, it } from "vitest";
import { clientIpFromCloudflare, countryFromCloudflare } from "./geo";

describe("countryFromCloudflare", () => {
  it("accepts supported market countries regardless of case", () => {
    expect(countryFromCloudflare("de")).toBe("DE");
    expect(countryFromCloudflare(" GB ")).toBe("GB");
    expect(countryFromCloudflare("US")).toBe("US");
  });

  it("rejects unknown, Tor, unsupported and malformed values", () => {
    for (const country of [null, "XX", "T1", "ZZ", "DEU", "<script>"]) {
      expect(countryFromCloudflare(country)).toBeNull();
    }
  });
});

describe("clientIpFromCloudflare", () => {
  it("accepts valid IPv4, IPv6 and IPv4-mapped IPv6 addresses", () => {
    expect(clientIpFromCloudflare("203.0.113.7")).toBe("203.0.113.7");
    expect(clientIpFromCloudflare("2001:db8::1")).toBe("2001:db8::1");
    expect(clientIpFromCloudflare("::ffff:192.0.2.1")).toBe("::ffff:192.0.2.1");
  });

  it("rejects malformed or non-address headers", () => {
    for (const address of [
      null,
      "999.1.1.1",
      "01.2.3.4",
      "1.2.3.4, 5.6.7.8",
      "1:2:3:4:5:6:7",
      "1:2:3:4:5:6:7:8:9",
      "2001::db8::1",
      "2001:db8:::1",
      "::ffff:999.1.1.1",
      "fe80::1%eth0",
      "<script>",
    ]) {
      expect(clientIpFromCloudflare(address)).toBeNull();
    }
  });
});
