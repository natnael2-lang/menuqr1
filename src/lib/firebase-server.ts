import { getApps, initializeApp } from "firebase/app";
import { collection, doc, getDoc, getDocs, getFirestore } from "firebase/firestore/lite";
import type { MenuItem, Restaurant } from "./types";

function serverDb() {
  const app =
    getApps().find((a) => a.name === "server") ??
    initializeApp(
      {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      },
      "server",
    );
  return getFirestore(app);
}

export interface PublicMenu {
  restaurant: Restaurant;
  items: MenuItem[];
}

/** Public read of an approved restaurant and its menu. Returns null if missing, not approved, or unreadable. */
export async function getPublicMenu(username: string): Promise<PublicMenu | null> {
  try {
    const db = serverDb();
    const nameSnap = await getDoc(doc(db, "usernames", username));
    if (!nameSnap.exists()) return null;
    const uid = nameSnap.data().uid as string;

    const restSnap = await getDoc(doc(db, "restaurants", uid));
    if (!restSnap.exists()) return null;
    const restaurant = { ...(restSnap.data() as Omit<Restaurant, "uid">), uid };
    if (restaurant.status !== "approved") return null;

    const menuSnap = await getDocs(collection(db, "restaurants", uid, "menu"));
    const items = menuSnap.docs.map(
      (d) => ({ ...(d.data() as Omit<MenuItem, "id">), id: d.id }) as MenuItem,
    );
    return { restaurant, items };
  } catch {
    return null;
  }
}
