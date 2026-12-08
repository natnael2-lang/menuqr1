"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { LocationField, type Coords } from "@/components/LocationField";
import { Button, ErrorNote, Field, inputCls, textareaCls } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";
import type { Key } from "@/lib/dictionary";
import { CURRENCIES } from "@/lib/format";
import { useT } from "@/lib/i18n";
import type { Restaurant } from "@/lib/types";

function SettingsForm({ restaurant }: { restaurant: Restaurant }) {
  const { t } = useT();
  const { refresh } = useAuth();
  const [f, setF] = useState({
    name: restaurant.name,
    nameAm: restaurant.nameAm ?? "",
    description: restaurant.description,
    descriptionAm: restaurant.descriptionAm ?? "",
    location: restaurant.location,
    phone: restaurant.phone ?? "",
    currency: restaurant.currency,
  });
  const [coords, setCoords] = useState<Coords | null>(
    typeof restaurant.lat === "number" && typeof restaurant.lng === "number"
      ? { lat: restaurant.lat, lng: restaurant.lng }
      : null,
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<Key | null>(null);

  const bind =
    (key: keyof typeof f) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setSaved(false);
      setF((prev) => ({ ...prev, [key]: e.target.value }));
    };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!f.name.trim() || !f.description.trim() || !f.location.trim()) return setError("errRequired");
    setBusy(true);
    try {
      const res = await fetch("/api/restaurant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: f.name.trim(),
          nameAm: f.nameAm.trim(),
          description: f.description.trim(),
          descriptionAm: f.descriptionAm.trim(),
          location: f.location.trim(),
          // null tells the server to remove the saved coordinates
          lat: coords ? coords.lat : null,
          lng: coords ? coords.lng : null,
          phone: f.phone.trim(),
          currency: f.currency,
        }),
      });
      if (!res.ok) throw new Error();
      await refresh();
      setSaved(true);
    } catch {
      setError("errGeneric");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-2xl space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("fName")}>
          <input className={inputCls} value={f.name} onChange={bind("name")} />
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
        onChange={(location) => {
          setSaved(false);
          setF((prev) => ({ ...prev, location }));
        }}
        coords={coords}
        onCoords={(c) => {
          setSaved(false);
          setCoords(c);
        }}
      />
      <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
        <Field label={t("fPhone")} optional>
          <input className={inputCls} type="tel" inputMode="tel" value={f.phone} onChange={bind("phone")} />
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

      {error && <ErrorNote>{t(error)}</ErrorNote>}
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={busy} className="px-8">
          {busy ? t("saving") : t("save")}
        </Button>
        {saved && (
          <span role="status" className="font-semibold text-leaf">
            {t("saved")}
          </span>
        )}
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { restaurant } = useAuth();
  const { t } = useT();
  if (!restaurant) return null;
  return (
    <div>
      <h1 className="font-display text-3xl">{t("settingsTitle")}</h1>
      <SettingsForm restaurant={restaurant} />
    </div>
  );
}