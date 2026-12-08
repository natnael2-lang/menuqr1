"use client";

import { Check, Copy, Dices } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, ErrorNote, Field, inputCls } from "@/components/ui";
import type { Key } from "@/lib/dictionary";
import { useT } from "@/lib/i18n";
import type { Restaurant } from "@/lib/types";

// No look-alike characters (0/O, 1/l/I) so it is easy to read out over the phone.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function generate(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export function ResetPassword({ restaurant, onClose }: { restaurant: Restaurant; onClose: () => void }) {
  const { t } = useT();
  const [password, setPassword] = useState(generate);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<Key | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) return setError("errPassword");
    setBusy(true);
    try {
      // The admin's JWT cookie is sent automatically; no token needed.
      const res = await fetch(`/api/admin/restaurants/${restaurant.uid}/password`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) setDone(true);
      else {
        const { error: code } = (await res.json().catch(() => ({}))) as { error?: string };
        setError(code === "not_configured" ? "resetNotConfigured" : "errGeneric");
      }
    } catch {
      setError("errGeneric");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard can be blocked */
    }
  }

  if (done) {
    return (
      <div className="space-y-5">
        <p>{t("passwordChanged")}</p>
        <div className="rounded-2xl bg-white p-4">
          <p className="text-sm text-muted">@{restaurant.username}</p>
          <p className="mt-1 break-all font-mono text-2xl font-semibold tracking-wide">{password}</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={copy}>
            {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
            {copied ? t("copied") : t("copyPassword")}
          </Button>
          <Button onClick={onClose}>{t("close")}</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-muted">{t("resetHelp", { name: restaurant.username })}</p>
      <Field label={t("newPassword")} hint={t("fPasswordHint")}>
        <div className="flex gap-2">
          <input
            className={`${inputCls} font-mono`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <Button
            type="button"
            variant="outline"
            className="h-12 shrink-0 px-4"
            onClick={() => setPassword(generate())}
          >
            <Dices size={18} aria-hidden="true" />
            {t("generatePassword")}
          </Button>
        </div>
      </Field>
      {error && <ErrorNote>{t(error)}</ErrorNote>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={busy} className="px-7">
          {busy ? t("saving") : t("resetPassword")}
        </Button>
      </div>
    </form>
  );
}