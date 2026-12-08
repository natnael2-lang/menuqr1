"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Restaurant } from "./types";

export interface SessionUser {
  uid: string;
  username: string;
  role: "admin" | "restaurant";
}

interface AuthState {
  user: SessionUser | null;
  restaurant: Restaurant | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
}

type AuthValue = AuthState & {
  /** Re-reads the session from the server (call after login, register or saving settings). */
  refresh: () => Promise<void>;
};

const initial: AuthState = {
  user: null,
  restaurant: null,
  isAdmin: false,
  loading: true,
  authError: null,
};

const AuthContext = createContext<AuthValue>({ ...initial, refresh: async () => {} });

const POLL_MS = 30_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(initial);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) throw new Error("bad status");
      const data = (await res.json()) as { user: SessionUser | null; restaurant: Restaurant | null };
      setState({
        user: data.user,
        restaurant: data.restaurant,
        isAdmin: data.user?.role === "admin",
        loading: false,
        authError: null,
      });
    } catch {
      setState((prev) => ({
        ...prev,
        loading: false,
        authError: "Unable to verify your account.",
      }));
    }
  }, []);

  useEffect(() => {
    void refresh();

    // Replaces the old live listener: pick up approval/suspension changes
    // while the tab is open, and when the person comes back to it.
    const id = setInterval(() => void refresh(), POLL_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  return <AuthContext.Provider value={{ ...state, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export async function logout() {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    window.location.href = "/login";
  }
}