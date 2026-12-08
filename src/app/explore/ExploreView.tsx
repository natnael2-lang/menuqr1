"use client";

import { LocateFixed, MapPin, Phone, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LangToggle } from "@/components/LangToggle";
import { Logo } from "@/components/Logo";
import { Plate } from "@/components/Plate";
import { buttonClass, TagChip } from "@/components/ui";
import { formatDistance, formatPrice, mapsLink, telUrl } from "@/lib/format";
import { useT } from "@/lib/i18n";
import type { DishResult, ExploreResult, ExploreParams } from "@/lib/explore";
import { TAGS, type Tag } from "@/lib/types";

export type ViewParams = ExploreParams;

const FILTER_TAGS: Tag[] = TAGS.filter((t) => t !== "popular");

function parsePrice(s: string): number | undefined {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
}

function buildUrl(p: ViewParams): string {
  const sp = new URLSearchParams();
  if (p.q.trim()) sp.set("q", p.q.trim());
  if (p.tags.length) sp.set("tags", p.tags.join(","));
  if (p.hideSold) sp.set("hide", "1");
  if (p.sort === "near") sp.set("sort", "near");
  if (p.minPrice !== undefined) sp.set("min", String(p.minPrice));
  if (p.maxPrice !== undefined) sp.set("max", String(p.maxPrice));
  // Three decimals is about 100 metres: enough for "nearest", not a precise location.
  if (p.lat !== undefined && p.lng !== undefined) {
    sp.set("lat", p.lat.toFixed(3));
    sp.set("lng", p.lng.toFixed(3));
  }
  const s = sp.toString();
  return s ? `/explore?${s}` : "/explore";
}

export function ExploreView({ params, result }: { params: ViewParams; result: ExploreResult | null }) {
  const { t, lang, pick } = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.q);
  const [minV, setMinV] = useState(params.minPrice?.toString() ?? "");
  const [maxV, setMaxV] = useState(params.maxPrice?.toString() ?? "");
  const [note, setNote] = useState<"locatingFailed" | "nearNeedsLocation" | null>(null);
  const [locating, setLocating] = useState(false);
  const first = useRef(true);

  const go = (next: Partial<ViewParams>) =>
    startTransition(() => router.replace(buildUrl({ ...params, q, ...next }), { scroll: false }));

  // Search as the person types, after a short pause.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      const min = parsePrice(minV);
      const max = parsePrice(maxV);
      if (q.trim() !== params.q.trim() || min !== params.minPrice || max !== params.maxPrice) {
        go({ q, minPrice: min, maxPrice: max });
      }
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, minV, maxV]);

  function locate(thenSort: boolean) {
    setNote(null);
    if (!("geolocation" in navigator)) return setNote("locatingFailed");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        go({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          ...(thenSort ? { sort: "near" } : {}),
        });
      },
      () => {
        setLocating(false);
        setNote("locatingFailed");
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  }

  const toggleTag = (tag: Tag) =>
    go({ tags: params.tags.includes(tag) ? params.tags.filter((x) => x !== tag) : [...params.tags, tag] });

  const chip = (active: boolean) =>
    `inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
      active ? "bg-ink text-paper" : "bg-white text-ink hover:bg-ink/5"
    }`;

  const distance = (km?: number) => (km === undefined ? null : t("away", { d: formatDistance(km) }));

  return (
    <div className="min-h-screen bg-paper">
      <header className="bg-ink text-paper">
        <div className="mx-auto max-w-3xl px-5 pb-8 pt-4">
          <div className="flex items-center justify-between">
            <Logo light />
            <div className="flex items-center gap-2">
              <LangToggle tone="dark" />
              <Link href="/login" className={buttonClass("darkOutline", "h-9 px-4 text-sm")}>
                {t("login")}
              </Link>
            </div>
          </div>
          <h1 className="mt-8 max-w-xl font-display text-3xl leading-[1.2] sm:text-5xl sm:leading-[1.12]">
            {t("exploreTitle")}
          </h1>
          <div className="relative mt-6">
            <Search
              size={20}
              aria-hidden="true"
              className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("exploreSearchPlaceholder")}
              aria-label={t("search")}
              className="h-14 w-full rounded-full bg-white pr-12 text-base text-ink placeholder:text-muted/60 focus:outline-none"
              style={{ paddingLeft: "3.25rem" }}
            />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  go({ q: "" });
                }}
                aria-label={t("close")}
                className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-ink/5"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-20 border-b border-mist bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl gap-2 overflow-x-auto px-5 py-3">
          <button
            type="button"
            aria-pressed={params.sort === "price"}
            className={chip(params.sort === "price")}
            onClick={() => go({ sort: "price" })}
          >
            {t("sortPrice")}
          </button>
          <button
            type="button"
            aria-pressed={params.sort === "near"}
            disabled={locating}
            className={chip(params.sort === "near")}
            onClick={() =>
              params.lat !== undefined ? go({ sort: "near" }) : locate(true)
            }
          >
            <LocateFixed size={16} aria-hidden="true" />
            {t("sortNearest")}
          </button>
          <span className="mx-1 w-px shrink-0 bg-mist" aria-hidden="true" />
          {FILTER_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={params.tags.includes(tag)}
              className={chip(params.tags.includes(tag))}
              onClick={() => toggleTag(tag)}
            >
              {t(`tag_${tag}`)}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={params.hideSold}
            className={chip(params.hideSold)}
            onClick={() => go({ hideSold: !params.hideSold })}
          >
            {t("hideSoldOut")}
          </button>
        </div>
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 pb-3">
          <span className="text-sm font-semibold">{t("priceRange")}</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={minV}
            onChange={(e) => setMinV(e.target.value)}
            placeholder={t("priceFrom")}
            aria-label={t("priceFrom")}
            className="h-10 w-28 rounded-full border border-mist bg-white px-4 text-sm focus:border-leaf focus:outline-none"
          />
          <span aria-hidden="true" className="text-muted">–</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={maxV}
            onChange={(e) => setMaxV(e.target.value)}
            placeholder={t("priceTo")}
            aria-label={t("priceTo")}
            className="h-10 w-28 rounded-full border border-mist bg-white px-4 text-sm focus:border-leaf focus:outline-none"
          />
          {(minV || maxV) && (
            <button
              type="button"
              onClick={() => {
                setMinV("");
                setMaxV("");
              }}
              className="cursor-pointer text-sm font-semibold underline underline-offset-4"
            >
              {t("clearPrice")}
            </button>
          )}
        </div>
      </div>

      <main
        className={`mx-auto max-w-3xl px-5 pb-20 pt-6 transition-opacity ${pending ? "opacity-60" : ""}`}
        aria-busy={pending}
      >
        {note && (
          <p role="alert" className="mb-5 rounded-xl bg-chili/10 px-4 py-3 text-sm font-medium text-chili">
            {t(note)}
          </p>
        )}

        {result === null ? (
          <p className="py-20 text-center text-muted">{t("exploreError")}</p>
        ) : (
          <>
            {result.restaurants.length > 0 && (
              <section className="mb-10">
                <h2 className="font-display text-2xl">{t("restaurantsTitle")}</h2>
                <ul className="mt-4 space-y-3">
                  {result.restaurants.map((r) => (
                    <li key={r.uid} className="rounded-2xl border border-mist bg-white p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-xl">{pick(r.name, r.nameAm)}</h3>
                          <p className="mt-0.5 text-sm text-muted">
                            {t("dishCount", { n: r.dishCount })}
                            {distance(r.distanceKm) && ` · ${distance(r.distanceKm)}`}
                          </p>
                        </div>
                        <Link href={`/r/${r.username}`} className={buttonClass("primary", "h-10 px-5 text-sm")}>
                          {t("seeMenu")}
                        </Link>
                      </div>
                      {pick(r.description, r.descriptionAm) && (
                        <p className="mt-3 line-clamp-2 max-w-prose text-[15px] text-muted">
                          {pick(r.description, r.descriptionAm)}
                        </p>
                      )}
                      <Contact restaurant={r} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {result.showDishes ? (
              <section>
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-2xl">{t("dishesTitle")}</h2>
                  <p className="text-sm text-muted">{t("resultsCount", { n: result.totalDishes })}</p>
                </div>
                {result.dishes.length === 0 ? (
                  <p className="py-16 text-center text-muted">{t("noDishes")}</p>
                ) : (
                  <ul className="mt-4 divide-y divide-mist rounded-2xl border border-mist bg-white">
                    {result.dishes.map((d) => (
                      <DishRow key={`${d.restaurantUid}-${d.id}`} dish={d} lang={lang} distance={distance(d.distanceKm)} />
                    ))}
                  </ul>
                )}
              </section>
            ) : (
              result.restaurants.length === 0 && (
                <p className="py-20 text-center text-muted">{t("noRestaurants")}</p>
              )
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Contact({
  restaurant,
}: {
  restaurant: { location: string; phone?: string; lat?: number; lng?: number };
}) {
  const { t } = useT();
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <a
        href={mapsLink(restaurant)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/15 px-4 py-1.5 text-sm font-semibold hover:bg-ink/5"
      >
        <MapPin size={15} aria-hidden="true" />
        <span className="max-w-[16rem] truncate">{restaurant.location}</span>
        <span className="text-muted">· {t("directions")}</span>
      </a>
      {restaurant.phone && (
        <a
          href={telUrl(restaurant.phone)}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-turmeric px-4 py-1.5 text-sm font-bold text-ink hover:bg-[#ffc44d]"
        >
          <Phone size={15} aria-hidden="true" />
          {t("call")}
        </a>
      )}
    </div>
  );
}

function DishRow({
  dish,
  lang,
  distance,
}: {
  dish: DishResult;
  lang: "en" | "am";
  distance: string | null;
}) {
  const { t, pick } = useT();
  const r = dish.restaurant;
  return (
    <li className={`p-4 sm:p-5 ${dish.available ? "" : "opacity-60"}`}>
      <div className="flex items-start gap-4">
        <Plate src={dish.thumb} className="size-16 sm:size-20" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg leading-snug">{pick(dish.name, dish.nameAm)}</h3>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${
                dish.available ? "bg-turmeric text-ink" : "bg-ink/10 text-ink/70"
              }`}
            >
              {formatPrice(dish.price, r.currency, lang)}
            </span>
          </div>
          <p className="mt-0.5 text-[15px]">
            <Link href={`/r/${r.username}`} className="font-semibold underline underline-offset-4">
              {pick(r.name, r.nameAm)}
            </Link>
            {distance && <span className="text-muted"> · {distance}</span>}
          </p>
          {(dish.lowest || !dish.available || dish.tags.length > 0) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {dish.lowest && (
                <span className="rounded-full bg-leaf px-2.5 py-0.5 text-xs font-bold text-white">
                  {t("lowestPrice")}
                </span>
              )}
              {!dish.available && (
                <span className="rounded-full bg-chili/10 px-2.5 py-0.5 text-xs font-semibold text-chili">
                  {t("soldOut")}
                </span>
              )}
              {dish.tags.map((tag) => (
                <TagChip key={tag} tag={tag} />
              ))}
            </div>
          )}
        </div>
      </div>
      <Contact restaurant={r} />
    </li>
  );
}

export function ExploreSkeleton() {
  return (
    <div className="min-h-screen bg-paper" aria-busy="true">
      <div className="bg-ink">
        <div className="mx-auto max-w-3xl px-5 pb-8 pt-16">
          <div className="h-10 w-3/4 animate-pulse rounded-xl bg-paper/15" />
          <div className="mt-6 h-14 w-full animate-pulse rounded-full bg-paper/10" />
        </div>
      </div>
      <div className="mx-auto max-w-3xl space-y-4 px-5 py-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-ink/5" />
        ))}
      </div>
    </div>
  );
}
