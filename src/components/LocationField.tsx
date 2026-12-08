"use client";

import { LocateFixed, MapPin, X } from "lucide-react";
import { useState } from "react";
import { Button, ErrorNote, Field, inputCls } from "@/components/ui";
import type { Key } from "@/lib/dictionary";
import { useT } from "@/lib/i18n";

export interface Coords {
  lat: number;
  lng: number;
}

/** Turns a position into a short readable address using OpenStreetMap (free, no key). */
async function addressFor(c: Coords, lang: string): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=17&lat=${c.lat}&lon=${c.lng}&accept-language=${lang}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("geocode failed");
  const data = (await res.json()) as {
    display_name?: string;
    address?: Record<string, string>;
  };
  const a = data.address ?? {};
  const place = a.neighbourhood || a.suburb || a.quarter || a.road || a.hamlet;
  const city = a.city || a.town || a.village || a.county || a.state;
  const parts = [place, city].filter((p, i, all): p is string => Boolean(p) && all.indexOf(p) === i);
  if (parts.length) return parts.join(", ");
  return (data.display_name ?? "").split(",").slice(0, 2).join(",").trim();
}

export function LocationField({
  value,
  onChange,
  coords,
  onCoords,
}: {
  value: string;
  onChange: (text: string) => void;
  coords: Coords | null;
  onCoords: (c: Coords | null) => void;
}) {
  const { t, lang } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Key | null>(null);

  function locate() {
    setError(null);
    if (!("geolocation" in navigator)) return setError("errGeo");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        // Five decimals is about one metre; more is false precision.
        const c = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        onCoords(c);
        try {
          const text = await addressFor(c, lang);
          if (text) onChange(text);
          else setError("errGeocode");
        } catch {
          setError("errGeocode");
        } finally {
          setBusy(false);
        }
      },
      () => {
        setError("errGeo");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  return (
    <div className="space-y-3">
      <Field label={t("fLocation")} hint={t("fLocationHint")}>
        <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
      </Field>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="h-10 px-4 text-sm" disabled={busy} onClick={locate}>
          <LocateFixed size={17} aria-hidden="true" />
          {busy ? t("gettingLocation") : t("useMyLocation")}
        </Button>
        {coords && (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1.5 text-sm font-semibold text-leaf">
              <MapPin size={15} aria-hidden="true" />
              {t("locationSaved")}
            </span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold underline underline-offset-4"
            >
              {t("locationCheck")}
            </a>
            <button
              type="button"
              onClick={() => onCoords(null)}
              className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-chili"
            >
              <X size={15} aria-hidden="true" />
              {t("locationRemove")}
            </button>
          </>
        )}
      </div>
      {!coords && <p className="text-sm text-muted">{t("locationHelp")}</p>}
      {error && <ErrorNote>{t(error)}</ErrorNote>}
    </div>
  );
}
