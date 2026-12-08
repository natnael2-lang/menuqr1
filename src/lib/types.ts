export type Lang = "en" | "am";
export type RestaurantStatus = "pending" | "approved" | "suspended";

export interface Category {
  id: string;
  name: string;
  nameAm?: string;
}

export interface Restaurant {
  uid: string;
  username: string;
  name: string;
  nameAm?: string;
  description: string;
  descriptionAm?: string;
  location: string;
  /** Exact spot, saved when the restaurant uses "Use my current location". */
  lat?: number;
  lng?: number;
  phone?: string;
  currency: string;
  categories: Category[];
  status: RestaurantStatus;
  createdAt?: number;
}

export const TAGS = ["fasting", "vegetarian", "spicy", "popular"] as const;
export type Tag = (typeof TAGS)[number];

export interface MenuItem {
  id: string;
  name: string;
  nameAm?: string;
  description?: string;
  descriptionAm?: string;
  price: number;
  categoryId: string;
  image?: string;
  /** Tiny square preview used in search results. */
  thumb?: string;
  available: boolean;
  tags: Tag[];
  libraryId?: string;
  createdAt?: number;
}

export interface QrCodeEntry {
  id: string;
  label: string;
  createdAt: number;
}

export const LIBRARY_CATEGORIES = [
  "breakfast",
  "main",
  "starter",
  "drink",
  "dessert",
  "other",
] as const;
export type LibraryCategory = (typeof LIBRARY_CATEGORIES)[number];

/** Public food photo managed by admins. `thumb` is small; the full image lives in `foodImages/{id}`. */
export interface FoodLibraryItem {
  id: string;
  name: string;
  nameAm?: string;
  description?: string;
  descriptionAm?: string;
  category?: LibraryCategory;
  tags: Tag[];
  thumb: string;
  createdAt?: number;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "breakfast", name: "Breakfast", nameAm: "ቁርስ" },
  { id: "main", name: "Main dishes", nameAm: "ዋና ምግቦች" },
  { id: "drinks", name: "Drinks", nameAm: "መጠጦች" },
  { id: "desserts", name: "Desserts", nameAm: "ጣፋጭ ምግቦች" },
];
