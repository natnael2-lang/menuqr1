import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getAdmin } from "@/lib/firebase-admin";

export const SESSION_COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export type Role = "admin" | "restaurant";
export interface Session {
  uid: string;
  username: string;
  role: Role;
}

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error("JWT_SECRET must be set to a random string of 32+ characters");
  return new TextEncoder().encode(s);
}

/** Signs a JWT and stores it in an httpOnly cookie. */
export async function createSession(a: {
  uid: string;
  username: string;
  role: Role;
  tokenVersion: number;
}) {
  const token = await new SignJWT({ username: a.username, role: a.role, tv: a.tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(a.uid)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Verifies the cookie's JWT, then checks the account still exists and that its
 * tokenVersion matches (a password reset bumps it, which signs the user out everywhere).
 * Role and username always come from the database, never from the token alone.
 */
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const uid = payload.sub;
    if (!uid) return null;

    const snap = await getAdmin().db.doc(`accounts/${uid}`).get();
    if (!snap.exists) return null;
    const acc = snap.data()!;
    if ((acc.tokenVersion ?? 0) !== payload.tv) return null;

    return { uid, username: acc.username as string, role: acc.role as Role };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<Session | null> {
  const s = await getSession();
  return s && s.role === "admin" ? s : null;
}