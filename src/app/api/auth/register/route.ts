import bcrypt from "bcryptjs";
import { getAdmin } from "@/lib/firebase-admin";
import { CURRENCIES, RESERVED_USERNAMES, USERNAME_RE } from "@/lib/format";
import { createSession } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/types";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return fail("errGeneric", 400);
  }

  const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : "");
  const username = s("username").toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  const name = s("name");
  const description = s("description");
  const location = s("location");
  const currency = s("currency");

  if (!name || !description || !location) return fail("errRequired", 400);
  if (name.length > 120 || description.length > 2000 || location.length > 300) return fail("errGeneric", 400);
  if (!USERNAME_RE.test(username) || RESERVED_USERNAMES.has(username)) return fail("errUsernameFormat", 400);
  if (password.length < 6 || password.length > 128) return fail("errPassword", 400);
  if (!(CURRENCIES as readonly string[]).includes(currency)) return fail("errGeneric", 400);

  let db;
  try {
    db = getAdmin().db;
  } catch {
    return fail("errGeneric", 503);
  }

  const lat = typeof b.lat === "number" && Number.isFinite(b.lat) ? b.lat : undefined;
  const lng = typeof b.lng === "number" && Number.isFinite(b.lng) ? b.lng : undefined;

  const uid = db.collection("restaurants").doc().id;
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const batch = db.batch();
    // create() fails if the username already exists, so this doubles as the uniqueness lock.
    batch.create(db.doc(`usernames/${username}`), { uid });
    batch.create(db.doc(`accounts/${uid}`), {
      username,
      passwordHash,
      role: "restaurant",
      tokenVersion: 0,
      createdAt: Date.now(),
    });
    batch.create(db.doc(`restaurants/${uid}`), {
      username,
      name,
      nameAm: s("nameAm"),
      description,
      descriptionAm: s("descriptionAm"),
      location,
      ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
      phone: s("phone"),
      currency,
      categories: DEFAULT_CATEGORIES,
      status: "pending",
      createdAt: Date.now(),
    });
    await batch.commit();
  } catch (err) {
    const code = (err as { code?: number }).code;
    return fail(code === 6 ? "errUsernameTaken" : "errGeneric", code === 6 ? 409 : 500);
  }

  await createSession({ uid, username, role: "restaurant", tokenVersion: 0 });
  return Response.json({ ok: true });
}