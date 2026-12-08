// Usage:
//   node --env-file=.env.local scripts/reset-restaurant-password.mjs tinafood
//   node --env-file=.env.local scripts/reset-restaurant-password.mjs --all

import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const arg = (process.argv[2] ?? "").trim().toLowerCase();
if (!arg) {
  console.error("Usage: reset-restaurant-password.mjs <username | --all>");
  process.exit(1);
}
if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error("FIREBASE_SERVICE_ACCOUNT is not set");
  process.exit(1);
}

const app =
  getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(app);

async function reset(uid, username) {
  const accRef = db.doc(`accounts/${uid}`);
  const acc = await accRef.get();
  if (acc.exists && acc.data().role !== "restaurant") {
    console.log(`skip ${username}: not a restaurant account (role=${acc.data().role})`);
    return;
  }
  const temp = crypto.randomBytes(9).toString("base64url");
  const passwordHash = await bcrypt.hash(temp, 10);

  if (acc.exists) {
    // bumping tokenVersion signs out any old sessions
    await accRef.update({ passwordHash, tokenVersion: (acc.data().tokenVersion ?? 0) + 1 });
  } else {
    await accRef.set({ username, passwordHash, role: "restaurant", tokenVersion: 0, createdAt: Date.now() });
  }
  console.log(`${username}\t${temp}`);
}

if (arg === "--all") {
  const snap = await db.collection("restaurants").get();
  for (const doc of snap.docs) {
    const username = String(doc.data().username ?? "").trim().toLowerCase();
    if (!username) { console.log(`skip ${doc.id}: no username`); continue; }
    const name = await db.doc(`usernames/${username}`).get();
    if (!name.exists || name.data().uid !== doc.id) {
      console.log(`skip ${username}: usernames/${username} doesn't point to this restaurant`);
      continue;
    }
    await reset(doc.id, username);
  }
} else {
  const name = await db.doc(`usernames/${arg}`).get();
  if (!name.exists) { console.error(`No usernames/${arg}`); process.exit(1); }
  const uid = name.data().uid;
  if (!(await db.doc(`restaurants/${uid}`).get()).exists) {
    console.error(`"${arg}" has no restaurant document, so it isn't a restaurant account.`);
    process.exit(1);
  }
  await reset(uid, arg);
}