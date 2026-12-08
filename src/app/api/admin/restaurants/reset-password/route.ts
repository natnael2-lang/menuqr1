import { getAdmin } from "@/lib/firebase-admin";

const reply = (error: string, status: number) => Response.json({ error }, { status });

/** Lets an admin set a new password for a restaurant that forgot theirs. */
export async function POST(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return reply("unauthorized", 401);

  let body: { uid?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply("bad_request", 400);
  }
  const { uid, password } = body;
  if (typeof uid !== "string" || !uid || typeof password !== "string") return reply("bad_request", 400);
  if (password.length < 6 || password.length > 128) return reply("weak_password", 400);

  let admin: ReturnType<typeof getAdmin>;
  try {
    admin = getAdmin();
  } catch {
    return reply("not_configured", 503);
  }
  const { auth, db } = admin;

  let callerUid: string;
  try {
    callerUid = (await auth.verifyIdToken(token)).uid;
  } catch {
    return reply("unauthorized", 401);
  }

  // Only people listed in the admins collection may do this.
  if (!(await db.doc(`admins/${callerUid}`).get()).exists) return reply("forbidden", 403);

  // Only restaurant accounts can be reset, never admin accounts.
  if (!(await db.doc(`restaurants/${uid}`).get()).exists) return reply("not_found", 404);

  try {
    await auth.updateUser(uid, { password });
    await auth.revokeRefreshTokens(uid); // signs out anyone using the old password
  } catch {
    return reply("failed", 500);
  }
  return Response.json({ ok: true });
}
