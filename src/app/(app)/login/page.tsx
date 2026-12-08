"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { AuthShell } from "@/components/AuthShell";
import { Button, ErrorNote, Field, inputCls } from "@/components/ui";

import { useAuth } from "@/lib/auth-context";
import type { Key } from "@/lib/dictionary";
import { useT } from "@/lib/i18n";

export default function LoginPage() {
  const { t } = useT();
  const router = useRouter();

  const { user, isAdmin, restaurant, loading, authError, refresh } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);

  // Once the session is known, send the person to the right place.
  useEffect(() => {
    if (loading) return;

    if (!user || authError) {
      setBusy(false);
      return;
    }

    if (isAdmin) {
      router.replace("/admin");
      return;
    }

    if (!restaurant) {
      setBusy(false);
      return;
    }

    const status = restaurant.status?.toLowerCase();

    if (status === "pending") {
      router.replace("/pending");
      return;
    }

    if (status === "suspended") {
      router.replace("/suspended");
      return;
    }

    router.replace("/dashboard");
  }, [user, isAdmin, restaurant, loading, authError, router]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError("errRequired");
      return;
    }

    setBusy(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      if (!res.ok) {
        setError(res.status === 401 ? "errLogin" : "errGeneric");
        setBusy(false);
        return;
      }

      // The cookie is set; load the session and let the effect above redirect.
      await refresh();
    } catch (err) {
      console.error("Login failed:", err);
      setError("errGeneric");
      setBusy(false);
    }
  }

  if (authError) {
    return (
      <AuthShell>
        <h1 className="font-display text-3xl">Authentication error</h1>
        <p className="mt-4 text-red-600">{authError}</p>
        <Button className="mt-6 w-full" variant="outline" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </AuthShell>
    );
  }

  if (user && (loading || busy)) {
    return (
      <AuthShell>
        <div className="py-12 text-center">
          <h1 className="font-display text-2xl">Verifying your account...</h1>
          <p className="mt-3 text-muted">Checking your administrator or restaurant permissions.</p>
        </div>
      </AuthShell>
    );
  }

  if (user && !loading && !isAdmin && !restaurant) {
    return (
      <AuthShell>
        <h1 className="font-display text-2xl">Restaurant account not found</h1>
        <p className="mt-3 text-muted">
          Your account is authenticated, but no restaurant profile was found. Please contact the
          administrator.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="font-display text-3xl">{t("loginTitle")}</h1>
      <p className="mt-2 text-muted">{t("loginSub")}</p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <Field label={t("fUsername")}>
          <input
            className={inputCls}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            disabled={busy}
          />
        </Field>

        <Field label={t("fPassword")}>
          <input
            className={inputCls}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            disabled={busy}
          />
        </Field>

        {error && <ErrorNote>{t(error)}</ErrorNote>}

        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Verifying..." : t("login")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {t("newHere")}{" "}
        <Link href="/register" className="font-semibold text-ink underline underline-offset-4">
          {t("registerCta")}
        </Link>
      </p>
    </AuthShell>
  );
}