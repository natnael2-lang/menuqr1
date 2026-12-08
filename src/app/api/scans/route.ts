import { getAdmin } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/session";

export async function GET(request: Request) {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });

  const uid = new URL(request.url).searchParams.get("uid") ?? "";
  if (!/^[A-Za-z0-9]{1,128}$/.test(uid)) return Response.json({ error: "bad uid" }, { status: 400 });

  const snap = await getAdmin().db.collection(`restaurants/${uid}/scans`).get();
  return Response.json({ rows: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
}