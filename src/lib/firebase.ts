import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { firebaseConfig } from "./firebase-config";

function firebaseApp(): FirebaseApp {
  return getApps().some((a) => a.name === "[DEFAULT]") ? getApp() : initializeApp(firebaseConfig);
}

// Lazy getter: nothing touches Firebase until the browser actually needs it.
// Firebase Auth is no longer used. Sign-in is a JWT cookie handled by /api/auth/*.
// The browser only reads public data from Firestore (approved restaurants and menus).
export const db = (): Firestore => getFirestore(firebaseApp());

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  return typeof window !== "undefined" ? window.location.origin : "";
}