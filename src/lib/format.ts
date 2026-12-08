import type { Lang } from "./types";

/** Show the Amharic text in Amharic mode and the English text in English mode, falling back to whichever exists. */
export function pick(lang: Lang, en?: string, am?: string): string {
  const e = (en ?? "").trim();
  const a = (am ?? "").trim();
  return lang === "am" ? a || e : e || a;
}

export const CURRENCIES = ["ETB", "USD", "EUR", "GBP", "AED"] as const;

export function formatPrice(n: number, currency: string, lang: Lang): string {
  const digits = Number.isInteger(n) ? 0 : 2;
  if (currency === "ETB") {
    const num = n.toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: 2,
    });
    return lang === "am" ? `${num} ብር` : `ETB ${num}`;
  }
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}

export function mapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Opens the exact saved spot when there is one, otherwise searches the typed address. */
export function mapsLink(r: { location: string; lat?: number; lng?: number }): string {
  return typeof r.lat === "number" && typeof r.lng === "number"
    ? `https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`
    : mapsUrl(r.location);
}

export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function telUrl(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export const USERNAME_RE = /^[a-z0-9_]{3,24}$/;
export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "www",
  "r",
  "login",
  "register",
  "dashboard",
  "menu",
  "support",
]);
