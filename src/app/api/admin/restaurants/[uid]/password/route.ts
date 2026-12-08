import bcrypt from "bcryptjs";
import { FieldValue } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/session";

const reply = (error: string, status: number) => Response.json({ error }, { status });

/** Admin: set a new password for a restaurant that forgot theirs. */
export async function POST(request: Request, { params }: { params: Promise<{ uid: string }> }) {
  if (!(await requireAdmin())) return reply("forbidden", 403);
  const { uid } = await params;

  let body: { password?: unknown };
  try {
    body = await request.json();
  } catch {
    return reply("bad_request", 400);
  }
  const password = body.password;
  if (typeof password !== "string" || password.length < 6 || password.length > 128) {
    return reply("weak_password", 400);
  }

  const { db } = getAdmin();
  const accRef = db.doc(`accounts/${uid}`);
  const acc = await accRef.get();
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    if (acc.exists) {
      // Only restaurant accounts can be reset here, never admin accounts.
      if (acc.data()!.role !== "restaurant") return reply("not_found", 404);
      await accRef.update({
        passwordHash,
        tokenVersion: FieldValue.increment(1), // signs out anyone using the old password
      });
    } else {
      // An existing restaurant that hasn't logged in since the switch: create its account now.
      const rest = await db.doc(`restaurants/${uid}`).get();
      if (!rest.exists) return reply("not_found", 404);
      await accRef.set({
        username: rest.data()!.username as string,
        passwordHash,
        role: "restaurant",
        tokenVersion: 0,
        createdAt: Date.now(),
      });
    }
  } catch {
    return reply("failed", 500);
  }
  return Response.json({ ok: true });
}