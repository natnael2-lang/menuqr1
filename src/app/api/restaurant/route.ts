import { FieldValue } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebase-admin";
import { CURRENCIES } from "@/lib/format";
import { getSession } from "@/lib/session";

const fail = (error: string, status: number) => Response.json({ error }, { status });

const TEXT_FIELDS: Record<string, number> = {
  name: 120,
  nameAm: 120,
  description: 2000,
  descriptionAm: 2000,
  location: 300,
  phone: 40,
  theme: 20,
};

/** A restaurant owner edits their own details. Status can never be changed here. */
export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return fail("unauthorized", 401);
  if (session.role !== "restaurant") return fail("forbidden", 403);

  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return fail("bad_request", 400);
  }

  const update: Record<string, unknown> = {};

  for (const [key, max] of Object.entries(TEXT_FIELDS)) {
    if (!(key in b)) continue;
    const v = b[key];
    if (typeof v !== "string" || v.trim().length > max) return fail("bad_request", 400);
    update[key] = v.trim();
  }
  if ("name" in update && !update.name) return fail("bad_request", 400);

  if ("currency" in b) {
    if (typeof b.currency !== "string" || !(CURRENCIES as readonly string[]).includes(b.currency)) {
      return fail("bad_request", 400);
    }
    update.currency = b.currency;
  }

  for (const key of ["lat", "lng"] as const) {
    if (!(key in b)) continue;
    if (b[key] === null) update[key] = FieldValue.delete();
    else if (typeof b[key] === "number" && Number.isFinite(b[key])) update[key] = b[key];
    else return fail("bad_request", 400);
  }

  if ("categories" in b) {
    const c = b.categories;
    if (!Array.isArray(c) || c.length > 50 || c.some((x) => !x || typeof x.id !== "string")) {
      return fail("bad_request", 400);
    }
    update.categories = c;
  }

  if (Object.keys(update).length === 0) return fail("bad_request", 400);

  try {
    await getAdmin().db.doc(`restaurants/${session.uid}`).update(update);
  } catch {
    return fail("failed", 500);
  }
  return Response.json({ ok: true });
}