import { getAdmin } from "@/lib/firebase-admin";
import { getSession } from "@/lib/session";

const noStore = { "Cache-Control": "no-store" };

/** Who am I? Returns the current user and, for restaurant accounts, their restaurant. */
export async function GET() {
  try {
    const session = await getSession();
    if (!session) return Response.json({ user: null, restaurant: null }, { headers: noStore });

    let restaurant: Record<string, unknown> | null = null;
    if (session.role === "restaurant") {
      const snap = await getAdmin().db.doc(`restaurants/${session.uid}`).get();
      if (snap.exists) restaurant = { ...snap.data(), uid: session.uid };
    }
    return Response.json({ user: session, restaurant }, { headers: noStore });
  } catch {
    return Response.json({ error: "failed" }, { status: 500, headers: noStore });
  }
}