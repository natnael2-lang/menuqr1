import { getAdmin } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/session";

const STATUSES = ["pending", "approved", "suspended"];

export async function PATCH(request: Request, ctx: { params: Promise<{ uid: string }> }) {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });

  const { uid } = await ctx.params;
  let status: unknown;
  try {
    status = ((await request.json()) as { status?: unknown }).status;
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  if (typeof status !== "string" || !STATUSES.includes(status)) {
    return Response.json({ error: "bad status" }, { status: 400 });
  }

  const ref = getAdmin().db.doc(`restaurants/${uid}`);
  if (!(await ref.get()).exists) return Response.json({ error: "not found" }, { status: 404 });
  await ref.update({ status });
  return Response.json({ ok: true });
}