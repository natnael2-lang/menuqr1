import bcrypt from "bcryptjs";
import { getAdmin } from "@/lib/firebase-admin";
import { USERNAME_RE } from "@/lib/format";
import { createSession, type Role } from "@/lib/session";

const fail = (error: string, status: number) => Response.json({ error }, { status });

// Compared against when the username doesn't exist, so timing doesn't reveal which usernames are real.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

/**
 * Existing restaurants were created with Firebase Auth. Their password only exists as a
 * Firebase hash, so on their first login we check it with Firebase one last time.
 * If it matches, the caller stores a bcrypt hash and Firebase is never needed for them again.
 */
async function verifyLegacyPassword(
  auth: ReturnType<typeof getAdmin>["auth"],
  uid: string,
  password: string,
): Promise<boolean> {
  try {
    const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!key) return false;
    const { email } = await auth.getUser(uid);
    if (!email) return false;
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${key}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: false }),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail("errGeneric", 400);
  }

  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!USERNAME_RE.test(username) || !password || password.length > 128) return fail("errLogin", 401);

  try {
    const { db, auth } = getAdmin();
    const nameSnap = await db.doc(`usernames/${username}`).get();
    const uid = nameSnap.exists ? (nameSnap.data()!.uid as string) : null;
    if (!uid) {
      await bcrypt.compare(password, DUMMY_HASH);
      return fail("errLogin", 401);
    }

    const accRef = db.doc(`accounts/${uid}`);
    const accSnap = await accRef.get();

    // Normal path: the account already has a JWT-era password hash.
    if (accSnap.exists) {
      const acc = accSnap.data()!;
      const ok = await bcrypt.compare(password, acc.passwordHash as string);
      if (!ok) return fail("errLogin", 401);

      await createSession({
        uid,
        username: acc.username as string,
        role: acc.role as Role,
        tokenVersion: (acc.tokenVersion as number) ?? 0,
      });
      return Response.json({ ok: true });
    }

    // Migration path: an existing restaurant that has never logged in since the switch.
    const restSnap = await db.doc(`restaurants/${uid}`).get();
    if (!restSnap.exists || !(await verifyLegacyPassword(auth, uid, password))) {
      await bcrypt.compare(password, DUMMY_HASH);
      return fail("errLogin", 401);
    }

    await accRef.set({
      username,
      passwordHash: await bcrypt.hash(password, 10),
      role: "restaurant",
      tokenVersion: 0,
      createdAt: Date.now(),
    });
    await createSession({ uid, username, role: "restaurant", tokenVersion: 0 });
    return Response.json({ ok: true });
  } catch {
    return fail("errGeneric", 500);
  }
}