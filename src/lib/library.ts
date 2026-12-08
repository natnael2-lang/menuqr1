import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "./firebase";
import type { FoodLibraryItem, LibraryCategory } from "./types";

let cache: Promise<FoodLibraryItem[]> | null = null;

/** Loads the public food library once per page session (thumbnails only). */
export function loadLibrary(force = false): Promise<FoodLibraryItem[]> {
  if (!cache || force) {
    cache = getDocs(query(collection(db(), "foodLibrary"), orderBy("name"), limit(400)))
      .then((snap) =>
        snap.docs.map(
          (d) => ({ ...(d.data() as Omit<FoodLibraryItem, "id">), id: d.id }) as FoodLibraryItem,
        ),
      )
      .catch((err) => {
        cache = null;
        throw err;
      });
  }
  return cache;
}

export function invalidateLibrary() {
  cache = null;
}

/** Matches every word of the search against English and Amharic names, descriptions, category and tags. */
export function searchLibrary(
  items: FoodLibraryItem[],
  q: string,
  category?: LibraryCategory,
): FoodLibraryItem[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const scored: { item: FoodLibraryItem; score: number }[] = [];

  for (const item of items) {
    if (category && item.category !== category) continue;
    if (words.length === 0) {
      scored.push({ item, score: 0 });
      continue;
    }
    const names = `${item.name} ${item.nameAm ?? ""}`.toLowerCase();
    const haystack = `${names} ${item.description ?? ""} ${item.descriptionAm ?? ""} ${item.category ?? ""} ${item.tags.join(" ")}`.toLowerCase();
    if (!words.every((w) => haystack.includes(w))) continue;
    // Names that start with the search come first, then names that contain it.
    const score = names.startsWith(words[0]) ? 0 : names.includes(words[0]) ? 1 : 2;
    scored.push({ item, score });
  }
  return scored.sort((a, b) => a.score - b.score).map((s) => s.item);
}
