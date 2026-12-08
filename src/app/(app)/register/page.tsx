"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { AuthShell } from "@/components/AuthShell";
import { LocationField, type Coords } from "@/components/LocationField";
import { Button, ErrorNote, Field, inputCls, textareaCls } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";
import type { Key } from "@/lib/dictionary";
import { CURRENCIES, RESERVED_USERNAMES, USERNAME_RE } from "@/lib/format";
import { useT } from "@/lib/i18n";

const empty = {
  name: "",
  nameAm: "",
  description: "",
  descriptionAm: "",
  location: "",
  phone: "",
  currency: "ETB",
  username: "",
  password: "",
};
type Form = typeof empty;

export default function RegisterPage() {
  const { t } = useT();
  const router = useRouter();
  const { refresh } = useAuth();
  const [f, setF] = useState<Form>(empty);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [error, setError] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);

  const bind =
    (key: keyof Form) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setF((prev) => ({ ...prev, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const username = f.username.trim().toLowerCase();
    if (!f.name.trim() || !f.description.trim() || !f.location.trim()) return setError("errRequired");
    if (!USERNAME_RE.test(username) || RESERVED_USERNAMES.has(username)) return setError("errUsernameFormat");
    if (f.password.length < 6) return setError("errPassword");

    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...f,
          username,
          ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: Key };

      if (!res.ok) {
        setError(data.error ?? "errGeneric");
        return;
      }

      await refresh();
      router.replace("/dashboard");
    } catch {
      setError("errGeneric");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell wide>
      <h1 className="font-display text-3xl">{t("registerTitle")}</h1>
      <p className="mt-2 max-w-prose text-muted">{t("registerSub")}</p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("fName")}>
            <input className={inputCls} value={f.name} onChange={bind("name")} autoComplete="organization" />
          </Field>
          <Field label={t("fNameAm")} optional>
            <input className={inputCls} lang="am" value={f.nameAm} onChange={bind("nameAm")} />
          </Field>
        </div>

        <Field label={t("fDesc")}>
          <textarea className={textareaCls} value={f.description} onChange={bind("description")} />
        </Field>
        <Field label={t("fDescAm")} optional>
          <textarea className={textareaCls} lang="am" value={f.descriptionAm} onChange={bind("descriptionAm")} />
        </Field>

        <LocationField
          value={f.location}
          onChange={(location) => setF((prev) => ({ ...prev, location }))}
          coords={coords}
          onCoords={setCoords}
        />

        <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
          <Field label={t("fPhone")} optional>
            <input
              className={inputCls}
              type="tel"
              inputMode="tel"
              value={f.phone}
              onChange={bind("phone")}
              autoComplete="tel"
            />
          </Field>
          <Field label={t("fCurrency")}>
            <select className={inputCls} value={f.currency} onChange={bind("currency")}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("fUsername")} hint={t("fUsernameHint")} className="sm:col-span-2">
            <input
              className={inputCls}
              value={f.username}
              onChange={bind("username")}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </Field>
          <Field label={t("fPassword")} hint={t("fPasswordHint")} className="sm:col-span-2">
            <input
              className={inputCls}
              type="password"
              value={f.password}
              onChange={bind("password")}
              autoComplete="new-password"
            />
          </Field>
        </div>

        {error && <ErrorNote>{t(error)}</ErrorNote>}
        <Button type="submit" disabled={busy} className="w-full sm:w-auto sm:px-8">
          {busy ? t("saving") : t("createAccount")}
        </Button>
      </form>

      <p className="mt-6 text-sm text-muted">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          {t("login")}
        </Link>
      </p>
    </AuthShell>
  );
}