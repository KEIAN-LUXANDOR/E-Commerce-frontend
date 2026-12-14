import { isMarketCountryCode, type MarketCountryCode } from "@/lib/market/countries";

export const GEO_COOKIE_NAME = "kl_geo_country";
export const GEO_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
export const CLIENT_IP_HEADER = "x-kl-client-ip";
export const PROXY_SECRET_HEADER = "x-kl-proxy-secret";

const NOT_A_COUNTRY = new Set(["XX", "T1"]);

export function countryFromCloudflare(header: string | null | undefined): MarketCountryCode | null {
  const code = header?.trim().toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(code) || NOT_A_COUNTRY.has(code)) return null;
  return isMarketCountryCode(code) ? code : null;
}

function isValidIpv4(address: string): boolean {
  const octets = address.split(".");
  if (octets.length !== 4) return false;

  return octets.every((octet) => {
    if (!/^(0|[1-9]\d{0,2})$/.test(octet)) return false;
    return Number(octet) <= 255;
  });
}

function isValidIpv6(address: string): boolean {
  if (!address.includes(":") || address.includes("%")) return false;

  let normalized = address;
  if (address.includes(".")) {
    const lastColon = address.lastIndexOf(":");
    if (lastColon < 0 || !isValidIpv4(address.slice(lastColon + 1))) return false;
    normalized = `${address.slice(0, lastColon + 1)}0:0`;
  }

  const compression = normalized.indexOf("::");
  if (compression !== normalized.lastIndexOf("::")) return false;

  const parts = compression < 0
    ? [normalized]
    : [normalized.slice(0, compression), normalized.slice(compression + 2)];
  const groups = parts.flatMap((part) => part === "" ? [] : part.split(":"));
  if (compression < 0 ? groups.length !== 8 : groups.length >= 8) return false;

  return groups.every((group) => /^[0-9a-fA-F]{1,4}$/.test(group));
}

export function clientIpFromCloudflare(header: string | null | undefined): string | null {
  const ip = header?.trim() ?? "";
  if (ip.length < 2 || ip.length > 45) return null;
  return (ip.includes(":") ? isValidIpv6(ip) : isValidIpv4(ip)) ? ip : null;
}
