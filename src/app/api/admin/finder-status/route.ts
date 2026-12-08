import { getAdmin } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/session";

export async function GET() {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });

  const snap = await getAdmin().db.collection("finderStats").orderBy("day", "desc").limit(30).get();
  return Response.json({ rows: snap.docs.map((d) => d.data()) });
}