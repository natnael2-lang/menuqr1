import { AggregateField, type Firestore } from "firebase-admin/firestore";
import { getAdmin } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/session";

// Sum aggregation bills about 1 read per call; the fallback sums the documents.
async function scanTotal(db: Firestore, uid: string): Promise<number> {
  const col = db.collection(`restaurants/${uid}/scans`);
  try {
    const snap = await col.aggregate({ total: AggregateField.sum("scans") }).get();
    return Number(snap.data().total) || 0;
  } catch {
    const snap = await col.get();
    return snap.docs.reduce((s, d) => s + (Number(d.data().scans) || 0), 0);
  }
}

export async function GET() {
  if (!(await requireAdmin())) return Response.json({ error: "forbidden" }, { status: 403 });

  const { db } = getAdmin();
  const snap = await db.collection("restaurants").get();
  const rows = await Promise.all(
    snap.docs.map(async (d) => ({ ...d.data(), uid: d.id, scans: await scanTotal(db, d.id) })),
  );
  return Response.json({ rows });
}