import { am, en } from "./dictionary";
import { distanceKm } from "./format";
import { TAGS, type Tag } from "./types";

/** Server-side data for the public "Find food" page. */

export interface PubRestaurant {
  uid: string;
  username: string;
  name: string;
  nameAm?: string;
  description: string;
  descriptionAm?: string;
  location: string;
  phone?: string;
  currency: string;
  lat?: number;
  lng?: number;
  dishCount: number;
}

export interface PubDish {
  id: string;
  restaurantUid: string;
  name: string;
  nameAm?: string;
  description?: string;
  descriptionAm?: string;
  price: number;
  thumb?: string;
  available: boolean;
  tags: Tag[];
  libraryId?: string;
}

export interface Index {
  restaurants: PubRestaurant[];
  dishes: PubDish[];
}

type FV = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  arrayValue?: { values?: FV[] };
  mapValue?: { fields?: Record<string, FV> };
};

function decode(v: FV | undefined): unknown {
  if (!v) return undefined;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("arrayValue" in v) return (v.arrayValue?.values ?? []).map(decode);
  if ("mapValue" in v) return decodeFields(v.mapValue?.fields ?? {});
  return undefined;
}

function decodeFields(fields: Record<string, FV>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));
}

interface Row {
  path: string[];
  data: Record<string, unknown>;
}

async function runQuery(structuredQuery: object): Promise<Row[]> {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:runQuery?key=${key}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ structuredQuery }),
  });
  if (!res.ok) throw new Error(`Firestore query failed (${res.status})`);
  const body = (await res.json()) as { document?: { name: string; fields?: Record<string, FV> } }[];
  return body
    .filter((r) => r.document)
    .map((r) => ({
      path: r.document!.name.split("/documents/")[1].split("/"),
      data: decodeFields(r.document!.fields ?? {}),
    }));
}

const fields = (...names: string[]) => ({ fields: names.map((fieldPath) => ({ fieldPath })) });

/**
 * One request for every approved restaurant and one for every dish (without the big photos),
 * joined here so pending or suspended restaurants never appear. The caller caches the result.
 */
export async function loadIndex(): Promise<Index> {
  const [restaurantRows, dishRows] = await Promise.all([
    runQuery({
      from: [{ collectionId: "restaurants" }],
      where: {
        fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "approved" } },
      },
      select: fields(
        "username", "name", "nameAm", "description", "descriptionAm",
        "location", "phone", "currency", "lat", "lng",
      ),
      limit: 2000,
    }),
    runQuery({
      from: [{ collectionId: "menu", allDescendants: true }],
      select: fields(
        "name", "nameAm", "description", "descriptionAm", "price",
        "thumb", "available", "tags", "libraryId",
      ),
      limit: 20000,
    }),
  ]);

  const restaurants = new Map<string, PubRestaurant>();
  for (const row of restaurantRows) {
    const uid = row.path[1];
    const d = row.data;
    restaurants.set(uid, {
      uid,
      username: String(d.username ?? ""),
      name: String(d.name ?? ""),
      nameAm: d.nameAm ? String(d.nameAm) : undefined,
      description: String(d.description ?? ""),
      descriptionAm: d.descriptionAm ? String(d.descriptionAm) : undefined,
      location: String(d.location ?? ""),
      phone: d.phone ? String(d.phone) : undefined,
      currency: String(d.currency ?? "ETB"),
      lat: typeof d.lat === "number" ? d.lat : undefined,
      lng: typeof d.lng === "number" ? d.lng : undefined,
      dishCount: 0,
    });
  }

  const dishes: PubDish[] = [];
  for (const row of dishRows) {
    // Path is restaurants/{uid}/menu/{id}
    const [, uid, , id] = row.path;
    const restaurant = restaurants.get(uid);
    if (!restaurant) continue;
    const d = row.data;
    if (typeof d.price !== "number") continue;
    restaurant.dishCount += 1;
    dishes.push({
      id,
      restaurantUid: uid,
      name: String(d.name ?? ""),
      nameAm: d.nameAm ? String(d.nameAm) : undefined,
      description: d.description ? String(d.description) : undefined,
      descriptionAm: d.descriptionAm ? String(d.descriptionAm) : undefined,
      price: d.price,
      thumb: d.thumb ? String(d.thumb) : undefined,
      available: d.available !== false,
      tags: Array.isArray(d.tags) ? (d.tags as Tag[]).filter((t) => TAGS.includes(t)) : [],
      libraryId: d.libraryId ? String(d.libraryId) : undefined,
    });
  }

  return { restaurants: [...restaurants.values()], dishes };
}

// ---------- search ----------

export interface ExploreParams {
  q: string;
  tags: Tag[];
  hideSold: boolean;
  sort: "price" | "near";
  minPrice?: number;
  maxPrice?: number;
  lat?: number;
  lng?: number;
}

export interface DishResult extends PubDish {
  restaurant: Omit<PubRestaurant, "dishCount" | "description" | "descriptionAm">;
  distanceKm?: number;
  lowest: boolean;
}

export interface RestaurantResult extends PubRestaurant {
  distanceKm?: number;
}

export interface ExploreResult {
  showDishes: boolean;
  restaurants: RestaurantResult[];
  dishes: DishResult[];
  totalDishes: number;
}

const words = (q: string) => q.trim().toLowerCase().split(/\s+/).filter(Boolean);

export function searchIndex(index: Index, p: ExploreParams): ExploreResult {
  const here = p.lat !== undefined && p.lng !== undefined ? { lat: p.lat, lng: p.lng } : null;
  const w = words(p.q);
  const byUid = new Map(index.restaurants.map((r) => [r.uid, r]));

  const km = (r: PubRestaurant) =>
    here && r.lat !== undefined && r.lng !== undefined
      ? distanceKm(here, { lat: r.lat, lng: r.lng })
      : undefined;

  const restaurants: RestaurantResult[] = index.restaurants
    .filter((r) => {
      if (w.length === 0) return true;
      const hay = `${r.name} ${r.nameAm ?? ""} ${r.location} ${r.username}`.toLowerCase();
      return w.every((x) => hay.includes(x));
    })
    .map((r) => ({ ...r, distanceKm: km(r) }))
    .sort((a, b) =>
      p.sort === "near" && here
        ? (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
        : a.name.localeCompare(b.name),
    );

  const hasPrice = p.minPrice !== undefined || p.maxPrice !== undefined;
  const showDishes = w.length > 0 || p.tags.length > 0 || hasPrice;
  if (!showDishes) {
    return { showDishes, restaurants: restaurants.slice(0, 60), dishes: [], totalDishes: 0 };
  }

  const matched: DishResult[] = [];
  for (const d of index.dishes) {
    const r = byUid.get(d.restaurantUid);
    if (!r) continue;
    if (p.hideSold && !d.available) continue;
    if (p.minPrice !== undefined && d.price < p.minPrice) continue;
    if (p.maxPrice !== undefined && d.price > p.maxPrice) continue;
    if (!p.tags.every((t) => d.tags.includes(t))) continue;
    if (w.length) {
      const tagWords = d.tags.flatMap((t) => [en[`tag_${t}`], am[`tag_${t}`]]);
      const hay = [d.name, d.nameAm, d.description, d.descriptionAm, r.name, r.nameAm, r.location, ...tagWords]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!w.every((x) => hay.includes(x))) continue;
    }
    matched.push({
      ...d,
      restaurant: {
        uid: r.uid,
        username: r.username,
        name: r.name,
        nameAm: r.nameAm,
        location: r.location,
        phone: r.phone,
        currency: r.currency,
        lat: r.lat,
        lng: r.lng,
      },
      distanceKm: km(r),
      lowest: false,
    });
  }

  // Prices are only comparable within one currency, so the "lowest" mark is per currency.
  const minByCurrency = new Map<string, number>();
  for (const d of matched) {
    if (!d.available) continue;
    const cur = d.restaurant.currency;
    minByCurrency.set(cur, Math.min(minByCurrency.get(cur) ?? Infinity, d.price));
  }
  for (const d of matched) {
    d.lowest = d.available && d.price === minByCurrency.get(d.restaurant.currency);
  }

  matched.sort((a, b) => {
    if (a.available !== b.available) return a.available ? -1 : 1;
    if (p.sort === "near" && here) {
      const diff = (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
      if (diff !== 0) return diff;
    }
    if (a.restaurant.currency === b.restaurant.currency && a.price !== b.price) return a.price - b.price;
    return a.name.localeCompare(b.name);
  });

  return {
    showDishes,
    // Only show restaurant matches when the text matched a restaurant name or place.
    restaurants: w.length ? restaurants.slice(0, 6) : [],
    dishes: matched.slice(0, 60),
    totalDishes: matched.length,
  };
}
