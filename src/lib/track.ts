import { getApps, initializeApp } from "firebase/app";
import { doc, getFirestore, increment, setDoc } from "firebase/firestore/lite";
import { firebaseConfig } from "./firebase-config";

/** Firestore document id for a scan counter. The main code (no table label) uses "main". */
export function scanId(label?: string): string {
  const clean = (label ?? "").trim().slice(0, 40);
  return clean ? `t_${encodeURIComponent(clean)}` : "main";
}

/**
 * Counts one scan. Uses the lightweight Firestore build so the public menu page
 * does not download the full SDK or Auth. Each browser tab session counts once per
 * restaurant and table, so refreshing the page does not inflate the number.
 */
export async function trackScan(uid: string, label?: string): Promise<void> {
  const id = scanId(label);
  const key = `menuqr-scan:${uid}:${id}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    /* storage can be blocked; count anyway */
  }

  try {
    const app = getApps().find((a) => a.name === "track") ?? initializeApp(firebaseConfig, "track");
    await setDoc(
      doc(getFirestore(app), "restaurants", uid, "scans", id),
      { label: (label ?? "").trim().slice(0, 40), scans: increment(1), lastAt: Date.now() },
      { merge: true },
    );
  } catch {
    /* counting must never break the menu */
  }
}
