// Creates (or resets) an admin account. Replaces the old "create a doc in /admins by hand" step.
//
// Usage:
//   node --env-file=.env.local scripts/create-admin.mjs <username> <password>
//
// Needs FIREBASE_SERVICE_ACCOUNT (the service account JSON on one line) in .env.local.

import bcrypt from "bcryptjs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const [usernameArg, password] = process.argv.slice(2);
const username = (usernameArg ?? "").trim().toLowerCase();

if (!/^[a-z0-9_]{3,24}$/.test(username) || !password || password.length < 8) {
  console.error("Usage: create-admin.mjs <username (a-z, 0-9, _, 3-24 chars)> <password (8+ chars)>");
  process.exit(1);
}
if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error("FIREBASE_SERVICE_ACCOUNT is not set");
  process.exit(1);
}

const app =
  getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(app);

const nameRef = db.doc(`usernames/${username}`);
const nameSnap = await nameRef.get();
const passwordHash = await bcrypt.hash(password, 10);

if (nameSnap.exists) {
  const uid = nameSnap.data().uid;
  const accRef = db.doc(`accounts/${uid}`);
  const acc = await accRef.get();
  if (!acc.exists || acc.data().role !== "admin") {
    console.error(`"${username}" is already used by a non-admin account. Pick another username.`);
    process.exit(1);
  }
  await accRef.update({ passwordHash, tokenVersion: (acc.data().tokenVersion ?? 0) + 1 });
  console.log(`Admin "${username}" already existed: password updated and old sessions signed out.`);
} else {
  const uid = db.collection("accounts").doc().id;
  const batch = db.batch();
  batch.create(nameRef, { uid });
  batch.create(db.doc(`accounts/${uid}`), {
    username,
    passwordHash,
    role: "admin",
    tokenVersion: 0,
    createdAt: Date.now(),
  });
  await batch.commit();
  console.log(`Admin "${username}" created.`);
}